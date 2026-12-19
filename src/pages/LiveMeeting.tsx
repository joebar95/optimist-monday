import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUOTE_BY_ID } from '../data/quotes';
import { ROLES, ROLE_KEYS } from '../models/types';
import { navigate } from '../hooks/useRoute';
import { useNow } from '../hooks/useNow';
import { useStore } from '../hooks/useStore';
import { currentIcebreakerId, currentQuoteId, eligibleMembers } from '../services/meetings';
import { moodStats } from '../services/mood';
import { capitalizeFirst, formatClock, formatDuration, formatLongDate } from '../utils/date';
import { IcebreakerPanel } from '../components/IcebreakerPanel';
import { IdeaEditor } from '../components/IdeaEditor';
import { Icon } from '../components/Icon';
import { MoodMeter } from '../components/MoodMeter';
import { QuotePanel } from '../components/QuotePanel';
import { RoleBoard } from '../components/RoleBoard';
import { Confirm, Sheet } from '../components/Sheet';
import { SurprisePanel } from '../components/SurprisePanel';
import { useToast } from '../components/Toast';
import { Button, cx } from '../components/ui';

export const STEPS = ['Citation', 'Mood Meter', 'Icebreaker', 'Rôles', 'Réunion', 'Clôture'] as const;

/** Mode réunion plein écran : parcours guidé, navigation libre, données enregistrées en continu. */
export function LiveMeeting() {
  const { liveMeeting: m, members, ideas, actions } = useStore();
  const toast = useToast();
  const now = useNow(1000);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [dir, setDir] = useState(1);
  const [notes, setNotes] = useState(m?.notes ?? '');
  const notesTimer = useRef<number>();

  useEffect(() => { if (!m && window.location.hash.startsWith('#/live')) navigate('/reunion'); }, [m]);
  // Sauvegarde différée des notes + enregistrement à la sortie
  useEffect(() => () => { if (notesTimer.current) { clearTimeout(notesTimer.current); } }, []);
  if (!m) return null;

  const step = Math.min(Math.max(0, m.step), STEPS.length - 1);
  const go = (s: number) => { setDir(s > step ? 1 : -1); actions.setStep(Math.min(Math.max(0, s), STEPS.length - 1)); };
  const next = () => {
    if (step === 0 && !m.quoteValidated) actions.validateQuote(true);
    if (step === 3 && !m.rolesValidated && ROLE_KEYS.some((r) => m.roles[r])) actions.validateRoles(true);
    go(step + 1);
  };
  const nameOf = (id: string | null) => members.find((x) => x.id === id)?.name ?? '—';
  const elapsed = m.startedAt ? now.getTime() - new Date(m.startedAt).getTime() : 0;
  const meetingIdeas = ideas.filter((i) => i.meetingId === m.id);
  const absent = new Set(m.absentIds);
  const present = eligibleMembers(members).filter((x) => !absent.has(x.id));
  const mood = moodStats(m.mood);
  const onNotes = (v: string) => {
    setNotes(v);
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = window.setTimeout(() => actions.setNotes(v), 400);
  };
  const nextLabel = step === 0 && !m.quoteValidated ? 'Valider et continuer' : step === 3 && !m.rolesValidated ? 'Valider et continuer' : 'Suivant';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F3F5FB] dark:bg-night-900">
      <header className="border-b border-black/5 bg-white/80 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+8px)] backdrop-blur-xl dark:border-white/10 dark:bg-night-800/80">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <button type="button" onClick={() => { if (notes !== m.notes) actions.setNotes(notes); navigate('/reunion'); }} className="flex h-10 w-10 items-center justify-center rounded-full bg-night/5 dark:bg-white/10" aria-label="Quitter le mode réunion (la réunion reste en cours)">
            <Icon name="x" size={20} />
          </button>
          <div className="text-center">
            <p className="font-rounded text-xl font-bold tabular-nums" aria-label="Temps écoulé">{formatDuration(elapsed)}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-night/45 dark:text-white/45">écoulé · {formatClock(now)}</p>
          </div>
          <button type="button" onClick={() => setRolesOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-night/5 dark:bg-white/10" aria-label="Voir les rôles">
            <Icon name="users" size={20} />
          </button>
        </div>
        <nav aria-label="Étapes de la réunion" className="mx-auto mt-2 flex max-w-xl gap-1.5">
          {STEPS.map((s, i) => (
            <button type="button" key={s} onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} aria-label={`Étape ${i + 1} : ${s}`} className="flex-1 py-1">
              <span className={cx('block h-1.5 rounded-full transition', i < step ? 'bg-violet/60' : i === step ? 'bg-gradient-to-r from-electric to-violet' : 'bg-night/10 dark:bg-white/15')} />
              <span className={cx('mt-1 block truncate text-[10px] font-semibold', i === step ? 'text-violet dark:text-violet-400' : 'text-night/40 dark:text-white/40')}>{s}</span>
            </button>
          ))}
        </nav>
      </header>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section key={step} className="mx-auto max-w-xl px-4 py-5" initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.22 }}>
            <h2 className="mb-4 text-[28px] font-bold tracking-tight">{step + 1}. {STEPS[step]}</h2>
            {step === 0 && <QuotePanel meeting={m} hero />}
            {step === 1 && <MoodMeter meeting={m} />}
            {step === 2 && <IcebreakerPanel meeting={m} />}
            {step === 3 && <RoleBoard meeting={m} />}
            {step === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {ROLE_KEYS.map((r) => (
                    <div key={r} className={`rounded-[20px] bg-gradient-to-br p-3 text-white ${ROLES[r].gradient}`}>
                      <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">{ROLES[r].emoji} {ROLES[r].label}</p>
                      <p className="text-lg font-bold">{nameOf(m.roles[r])}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button variant="primary" size="lg" icon="bulb" onClick={() => setIdeaOpen(true)}>Idée</Button>
                  <Button size="lg" icon="question" onClick={() => setSurpriseOpen(true)}>Surprise</Button>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Notes de réunion</span>
                  <textarea value={notes} onChange={(e) => onNotes(e.target.value)} onBlur={() => actions.setNotes(notes)} rows={6} placeholder="Décisions, actions, points clés…"
                    className="w-full rounded-[20px] bg-white p-4 text-[16px] outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-electric dark:bg-night-700 dark:ring-white/10" />
                </label>
                <div>
                  <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">Idées de cette réunion ({meetingIdeas.length})</p>
                  {meetingIdeas.length === 0 ? <p className="text-sm text-night/50 dark:text-white/50">Aucune idée pour l’instant.</p> : (
                    <ul className="space-y-2">{meetingIdeas.map((i) => <li key={i.id} className="rounded-2xl bg-white px-4 py-3 font-medium dark:bg-night-700">💡 {i.title}</li>)}</ul>
                  )}
                </div>
              </div>
            )}
            {step === 5 && (
              <div className="space-y-4">
                <div className="rounded-[28px] bg-white p-5 shadow-card dark:bg-night-700/80">
                  <p className="text-lg font-bold">{capitalizeFirst(formatLongDate(m.id))}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-night/50 dark:text-white/50">Durée</dt><dd className="text-lg font-semibold">{formatDuration(elapsed)}</dd></div>
                    <div><dt className="text-night/50 dark:text-white/50">Participants</dt><dd className="text-lg font-semibold">{present.length}{m.absentIds.length ? ` (+${m.absentIds.length} abs.)` : ''}</dd></div>
                    <div><dt className="text-night/50 dark:text-white/50">Énergie</dt><dd className="text-lg font-semibold">{mood.average === null ? '—' : `${mood.average.toFixed(1)} / 5`}</dd></div>
                    <div><dt className="text-night/50 dark:text-white/50">Idées</dt><dd className="text-lg font-semibold">{meetingIdeas.length}</dd></div>
                    <div><dt className="text-night/50 dark:text-white/50">Questions surprises</dt><dd className="text-lg font-semibold">{m.surpriseIds.length}</dd></div>
                    <div><dt className="text-night/50 dark:text-white/50">Icebreaker</dt><dd className="text-lg font-semibold">{m.icebreakerDone ? 'Réalisé' : 'Non réalisé'}</dd></div>
                  </dl>
                  <p className="mt-3 text-sm text-night/60 dark:text-white/60">Citation : {m.quoteValidated ? `« ${QUOTE_BY_ID.get(currentQuoteId(m))?.text} »` : 'non validée'}</p>
                  <p className="mt-1 text-sm text-night/60 dark:text-white/60">Icebreaker : {ICEBREAKER_BY_ID.get(currentIcebreakerId(m))?.title}</p>
                </div>
                {!m.rolesValidated && <p className="rounded-2xl bg-[#FF9F43]/15 px-4 py-3 text-sm text-[#B35F00] dark:text-[#FFB866]">Les rôles ne sont pas validés : ils ne seront pas comptés dans l’historique de rotation. <button type="button" className="font-semibold underline" onClick={() => go(3)}>Les valider</button></p>}
                <Button variant="primary" size="lg" icon="flag" className="w-full" onClick={() => setConfirmClose(true)}>CLÔTURER LA RÉUNION</Button>
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      <footer className="border-t border-black/5 bg-white/85 px-4 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-3 backdrop-blur-xl dark:border-white/10 dark:bg-night-800/85">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <Button icon="left" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Étape précédente" className="w-11 shrink-0 !px-0" />
          <Button icon="bulb" onClick={() => setIdeaOpen(true)} aria-label="Ajouter une idée rapide" className="w-11 shrink-0 !px-0" />
          <Button icon="question" onClick={() => setSurpriseOpen(true)} aria-label="Question surprise" className="w-11 shrink-0 !px-0" />
          {step < STEPS.length - 1 ? (
            <Button variant="primary" className="flex-1 whitespace-nowrap" onClick={next}>{nextLabel} <Icon name="right" size={18} /></Button>
          ) : (
            <Button variant="primary" className="flex-1" icon="flag" onClick={() => setConfirmClose(true)}>Clôturer</Button>
          )}
        </div>
      </footer>

      <IdeaEditor open={ideaOpen} onClose={() => setIdeaOpen(false)} />
      <Sheet open={surpriseOpen} onClose={() => setSurpriseOpen(false)} title="Question surprise"><SurprisePanel meeting={m} compact /></Sheet>
      <Sheet open={rolesOpen} onClose={() => setRolesOpen(false)} title="Rôles du jour">
        <ul className="space-y-2">
          {ROLE_KEYS.map((r) => (
            <li key={r} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 dark:bg-night-700">
              <span>{ROLES[r].emoji} {ROLES[r].label}</span><strong>{nameOf(m.roles[r])}</strong>
            </li>
          ))}
        </ul>
        <Button className="mt-4 w-full" onClick={() => { setRolesOpen(false); go(3); }}>Modifier les rôles</Button>
      </Sheet>
      <Confirm open={confirmClose} title="Clôturer la réunion ?" message="Le résumé sera enregistré dans l’historique. Vous ne pourrez plus modifier cette réunion depuis le mode réunion." confirmLabel="Clôturer"
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => { actions.setNotes(notes); actions.closeMeeting(); setConfirmClose(false); toast('Réunion clôturée et enregistrée', 'success'); navigate('/historique'); }} />
    </div>
  );
}
