import { motion } from 'motion/react';
import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUOTE_BY_ID } from '../data/quotes';
import { APP_NAME, APP_SLOGAN } from '../data/defaults';
import { ROLES, ROLE_KEYS } from '../models/types';
import { navigate, type Route } from '../hooks/useRoute';
import { useNow } from '../hooks/useNow';
import { useStore } from '../hooks/useStore';
import { currentIcebreakerId, currentQuoteId } from '../services/meetings';
import { capitalizeFirst, countdownTo, formatClock, formatDuration, formatLongDate, parisWallTimeToDate } from '../utils/date';
import { Icon, type IconName } from '../components/Icon';
import { Button, Card, SectionTitle } from '../components/ui';

function Countdown({ target }: { target: Date }) {
  const now = useNow(1000);
  const c = countdownTo(target, now);
  if (c.past) return <p className="text-lg font-semibold">C’est l’heure ! ☕️</p>;
  const cells = [[c.days, 'j'], [c.hours, 'h'], [c.minutes, 'min'], [c.seconds, 's']] as const;
  return (
    <div className="flex gap-2" aria-label={`Compte à rebours : ${c.days} jours ${c.hours} heures ${c.minutes} minutes`} role="timer">
      {cells.map(([v, u]) => (
        <div key={u} className="min-w-[58px] rounded-2xl bg-white/12 px-2 py-2 text-center backdrop-blur">
          <span className="block font-rounded text-2xl font-bold tabular-nums">{String(v).padStart(2, '0')}</span>
          <span className="text-[11px] uppercase tracking-wider text-white/65">{u}</span>
        </div>
      ))}
    </div>
  );
}

const QUICK: { route: Route; title: string; text: string; icon: IconName; color: string }[] = [
  { route: '/citation', title: 'Citation', text: 'Inspiration du jour', icon: 'quote', color: 'from-[#3478F6] to-[#5B93F8]' },
  { route: '/icebreaker', title: 'Icebreaker', text: '10 minutes max', icon: 'spark', color: 'from-[#7856FF] to-[#9F86FF]' },
  { route: '/mood', title: 'Mood', text: 'Énergie collective', icon: 'gauge', color: 'from-[#0EA5A4] to-[#34C3B5]' },
  { route: '/surprise', title: 'Surprise !', text: 'Question qui relance', icon: 'question', color: 'from-[#F2994A] to-[#F7B267]' },
];

export function HomePage() {
  const { currentMeeting: m, liveMeeting, members, settings, ideas, actions } = useStore();
  const now = useNow(1000);
  if (!m) return null;
  const quote = QUOTE_BY_ID.get(currentQuoteId(m));
  const ice = ICEBREAKER_BY_ID.get(currentIcebreakerId(m));
  const target = parisWallTimeToDate(m.id, settings.meetingTime);
  const nameOf = (id: string | null) => members.find((x) => x.id === id)?.name ?? '—';
  const openIdeas = ideas.filter((i) => i.status !== 'Réalisée' && i.status !== 'Abandonnée').length;

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-[calc(env(safe-area-inset-bottom)+104px)] pt-[calc(env(safe-area-inset-top)+16px)]">
      <header className="mb-5 flex items-end justify-between">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-violet dark:text-violet-400">{formatLongDate(m.id).split(' ')[0]} · {settings.meetingTime.replace(':', 'h')}</p>
          <h1 className="bg-gradient-to-r from-night to-violet bg-clip-text text-[34px] font-extrabold leading-tight tracking-tight text-transparent dark:from-white dark:to-violet-400">{APP_NAME}</h1>
          <p className="text-[15px] font-medium text-night/55 dark:text-white/55">{APP_SLOGAN}</p>
        </div>
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="h-12 w-12 rounded-[14px] shadow-card" />
      </header>

      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} aria-label="Prochaine réunion"
        className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-night via-[#1B2B66] to-violet p-6 text-white shadow-glow">
        <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-electric/50 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-violet/50 blur-3xl" aria-hidden="true" />
        <div className="relative">
          {liveMeeting ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-[#6EF2A4]">● Réunion en cours</p>
              <p className="mt-1 text-2xl font-bold">{capitalizeFirst(formatLongDate(liveMeeting.id))}</p>
              <p className="mt-1 text-white/70">Démarrée à {liveMeeting.startedAt ? formatClock(new Date(liveMeeting.startedAt)) : '—'} · {liveMeeting.startedAt ? formatDuration(now.getTime() - new Date(liveMeeting.startedAt).getTime()) : ''}</p>
              <Button variant="light" size="lg" icon="play" className="mt-5 w-full" onClick={() => navigate('/live')}>REPRENDRE LA RÉUNION</Button>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-white/70">Prochaine réunion</p>
              <p className="mt-1 text-2xl font-bold">{capitalizeFirst(formatLongDate(m.id))}</p>
              <p className="mb-4 text-white/70">{settings.meetingTime.replace(':', 'h')} · présentiel</p>
              <Countdown target={target} />
              <Button variant="light" size="lg" icon="play" className="mt-5 w-full" onClick={() => { actions.startMeeting(); navigate('/live'); }}>DÉMARRER LA RÉUNION</Button>
            </>
          )}
        </div>
      </motion.section>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {QUICK.map((q, i) => (
          <motion.button type="button" key={q.route} onClick={() => navigate(q.route)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} whileTap={{ scale: 0.96 }}
            className="flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-card ring-1 ring-black/5 dark:bg-night-700/80 dark:ring-white/5">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-white ${q.color}`}><Icon name={q.icon} size={22} /></span>
            <span className="min-w-0"><span className="block truncate font-semibold">{q.title}</span><span className="block truncate text-xs text-night/50 dark:text-white/50">{q.text}</span></span>
          </motion.button>
        ))}
      </div>
      <Card className="mt-3 !p-4" onClick={() => navigate('/idees')} label="Ouvrir le parking des idées">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#E0559A] to-[#F08BBE] text-white"><Icon name="bulb" size={22} /></span>
          <span className="flex-1"><span className="block font-semibold">Parking des idées</span><span className="text-xs text-night/50 dark:text-white/50">{openIdeas} idée(s) ouverte(s)</span></span>
          <Icon name="right" size={18} className="text-night/30 dark:text-white/30" />
        </div>
      </Card>

      <SectionTitle>Citation du jour</SectionTitle>
      {quote && (
        <Card onClick={() => navigate('/citation')} label="Ouvrir la citation">
          <p className="text-[19px] font-semibold leading-snug">« {quote.text} »</p>
          <p className="mt-2 text-sm text-night/50 dark:text-white/50">{quote.author ?? 'Collection OptiMIST'} · {quote.theme}{m.quoteValidated ? ' · ✓ retenue' : ''}</p>
        </Card>
      )}

      <SectionTitle>Icebreaker proposé</SectionTitle>
      {ice && (
        <Card onClick={() => navigate('/icebreaker')} label="Ouvrir l’icebreaker">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-violet dark:text-violet-400">{ice.category} · {ice.duration} min</p>
              <p className="mt-1 text-lg font-bold">{ice.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-night/60 dark:text-white/60">{ice.instruction}</p>
            </div>
            <Icon name="right" size={18} className="mt-1 shrink-0 text-night/30 dark:text-white/30" />
          </div>
        </Card>
      )}

      <SectionTitle action={<span className="text-xs font-semibold text-night/45 dark:text-white/45">{m.rolesValidated ? '✓ Validés' : 'Proposition'}</span>}>Les quatre rôles</SectionTitle>
      <Card onClick={() => navigate('/roles')} label="Gérer les rôles" className="!p-3">
        <div className="grid grid-cols-2 gap-2">
          {ROLE_KEYS.map((r) => (
            <div key={r} className={`rounded-[18px] bg-gradient-to-br p-3 text-white ${ROLES[r].gradient}`}>
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">{ROLES[r].emoji} {ROLES[r].label}</p>
              <p className="mt-0.5 text-lg font-bold">{nameOf(m.roles[r])}</p>
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}
