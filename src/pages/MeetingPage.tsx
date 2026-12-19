import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUOTE_BY_ID } from '../data/quotes';
import { navigate } from '../hooks/useRoute';
import { useStore } from '../hooks/useStore';
import { currentIcebreakerId, currentQuoteId, eligibleMembers } from '../services/meetings';
import { moodStats } from '../services/mood';
import { capitalizeFirst, formatClock, formatLongDate } from '../utils/date';
import { RoleBoard } from '../components/RoleBoard';
import { Screen } from '../components/Screen';
import { Icon } from '../components/Icon';
import { Button, Card, SectionTitle, cx } from '../components/ui';

export function MeetingPage() {
  const { currentMeeting: m, liveMeeting, members, settings, actions } = useStore();
  if (!m) return null;
  const absent = new Set(m.absentIds);
  const elig = eligibleMembers(members);
  const presentCount = elig.filter((x) => !absent.has(x.id)).length;
  const checklist = [
    { ok: m.quoteValidated, label: 'Citation validée', detail: QUOTE_BY_ID.get(currentQuoteId(m))?.text.slice(0, 48) + '…', route: '/citation' as const },
    { ok: m.icebreakerDone, label: 'Icebreaker réalisé', detail: ICEBREAKER_BY_ID.get(currentIcebreakerId(m))?.title, route: '/icebreaker' as const },
    { ok: moodStats(m.mood).count > 0, label: 'Mood Meter saisi', detail: `${moodStats(m.mood).count} réponse(s)`, route: '/mood' as const },
    { ok: m.rolesValidated, label: 'Rôles validés', detail: m.rolesValidated ? 'Enregistrés dans l’historique' : 'Proposition provisoire', route: '/roles' as const },
  ];

  return (
    <Screen title="Réunion" subtitle={<span className="">{capitalizeFirst(formatLongDate(m.id))} · {settings.meetingTime.replace(':', 'h')}</span>}>
      {liveMeeting ? (
        <Card className="bg-gradient-to-r from-[#34C759] to-[#30B0C7] !text-white">
          <p className="font-semibold">● Réunion en cours depuis {liveMeeting.startedAt ? formatClock(new Date(liveMeeting.startedAt)) : '—'}</p>
          <Button variant="light" size="lg" icon="play" className="mt-3 w-full" onClick={() => navigate('/live')}>REPRENDRE LE MODE RÉUNION</Button>
        </Card>
      ) : (
        <Button variant="primary" size="lg" icon="play" className="w-full" onClick={() => { actions.startMeeting(); navigate('/live'); }}>DÉMARRER LA RÉUNION</Button>
      )}

      <SectionTitle action={<span className="text-xs font-semibold text-night/45 dark:text-white/45">{presentCount} présent(s) / {elig.length}</span>}>Présences</SectionTitle>
      <Card className="!p-3">
        <p className="mb-2 px-1 text-sm text-night/55 dark:text-white/55">Touchez un nom pour le déclarer absent pour cette réunion.</p>
        <div className="flex flex-wrap gap-2">
          {elig.map((x) => {
            const isAbsent = absent.has(x.id);
            return (
              <button type="button" key={x.id} aria-pressed={!isAbsent} onClick={() => actions.setAbsent(x.id, !isAbsent)}
                className={cx('rounded-full px-3.5 py-2 text-sm font-semibold transition', isAbsent ? 'bg-night/5 text-night/40 line-through dark:bg-white/5 dark:text-white/35' : 'bg-electric/12 text-electric dark:text-electric-400')}>
                {x.name}{isAbsent ? ' · absent' : ''}
              </button>
            );
          })}
        </div>
      </Card>

      <SectionTitle>Rôles de la semaine</SectionTitle>
      <RoleBoard meeting={m} />

      <SectionTitle>Préparation</SectionTitle>
      <Card className="!p-2">
        <ul>
          {checklist.map((c) => (
            <li key={c.label}>
              <button type="button" onClick={() => navigate(c.route)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left active:bg-night/5 dark:active:bg-white/5">
                <span className={cx('flex h-7 w-7 items-center justify-center rounded-full', c.ok ? 'bg-[#34C759] text-white' : 'bg-night/8 text-night/35 ring-1 ring-night/15 dark:text-white/35 dark:ring-white/20')}>
                  {c.ok && <Icon name="check" size={16} />}
                </span>
                <span className="min-w-0 flex-1"><span className="block font-medium">{c.label}</span><span className="block truncate text-xs text-night/50 dark:text-white/50">{c.detail}</span></span>
                <Icon name="right" size={16} className="text-night/30 dark:text-white/30" />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </Screen>
  );
}
