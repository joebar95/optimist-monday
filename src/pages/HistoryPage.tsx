import { useMemo, useState } from 'react';
import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUESTION_BY_ID } from '../data/questions';
import { QUOTE_BY_ID } from '../data/quotes';
import { ROLES, ROLE_KEYS, type Meeting } from '../models/types';
import { useStore } from '../hooks/useStore';
import { currentIcebreakerId, currentQuoteId } from '../services/meetings';
import { moodStats } from '../services/mood';
import { computeStats, nameResolver } from '../services/stats';
import { capitalizeFirst, formatLongDate, formatShortDate } from '../utils/date';
import { MoodChart } from '../components/MoodChart';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { Card, EmptyState, Pill, SectionTitle, Segmented } from '../components/ui';

const STATUS_LABEL: Record<Meeting['status'], string> = { prepared: 'Préparée', in_progress: 'En cours', closed: 'Clôturée' };

export function HistoryPage() {
  const { meetings, members, ideas } = useStore();
  const [tab, setTab] = useState<'meetings' | 'stats'>('meetings');
  const [detail, setDetail] = useState<Meeting | null>(null);
  const stats = useMemo(() => computeStats(meetings, members), [meetings, members]);
  const nameOf = useMemo(() => nameResolver(members, meetings), [members, meetings]);
  const list = [...meetings].sort((a, b) => b.id.localeCompare(a.id));

  return (
    <Screen title="Historique" subtitle={`${stats.meetingsCount} réunion(s) clôturée(s)`}>
      <Segmented label="Affichage" value={tab} onChange={setTab} options={[{ value: 'meetings', label: 'Réunions' }, { value: 'stats', label: 'Statistiques' }]} />

      {tab === 'meetings' && (
        <div className="mt-4 space-y-3">
          {list.length === 0 && <EmptyState icon="history" title="Aucune réunion" text="Les réunions apparaîtront ici." />}
          {list.map((m) => {
            const s = moodStats(m.mood);
            return (
              <Card key={m.id} onClick={() => setDetail(m)} label={`Réunion du ${capitalizeFirst(formatLongDate(m.id))}`} className="!p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{capitalizeFirst(formatLongDate(m.id))}</p>
                  <Pill className={m.status === 'closed' ? 'bg-[#34C759]/15 text-[#1F8F3E] dark:text-[#6EF2A4]' : m.status === 'in_progress' ? 'bg-[#FF9F43]/15 text-[#B35F00]' : undefined}>{STATUS_LABEL[m.status]}</Pill>
                </div>
                <p className="mt-1 text-sm text-night/55 dark:text-white/55">
                  {m.status === 'closed' ? `${m.participants.length} participant(s)` : 'À venir'} · Énergie {s.average === null ? '—' : s.average.toFixed(1)} · {ideas.filter((i) => i.meetingId === m.id).length} idée(s)
                </p>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'stats' && (
        <div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              ['Réunions', stats.meetingsCount],
              ['Citations utilisées', stats.quotesUsed.length],
              ['Icebreakers réalisés', stats.icebreakersDone.length],
              ['Mesures d’énergie', stats.moodSeries.length],
            ].map(([l, v]) => (
              <Card key={l as string} className="!p-4"><p className="font-rounded text-3xl font-bold">{v}</p><p className="text-sm text-night/55 dark:text-white/55">{l}</p></Card>
            ))}
          </div>

          <SectionTitle>Évolution collective du Mood Meter</SectionTitle>
          <Card><MoodChart series={stats.moodSeries} /></Card>

          <SectionTitle>Dernière attribution de chaque rôle</SectionTitle>
          <Card className="!p-2">
            <ul>{ROLE_KEYS.map((r) => (
              <li key={r} className="flex items-center justify-between px-3 py-2.5">
                <span>{ROLES[r].emoji} {ROLES[r].label}</span>
                <span className="text-right text-sm"><strong>{stats.lastAssignment[r]?.name ?? '—'}</strong>{stats.lastAssignment[r] && <span className="block text-xs text-night/45 dark:text-white/45">{formatShortDate(stats.lastAssignment[r]!.date)}</span>}</span>
              </li>
            ))}</ul>
          </Card>

          <SectionTitle>Répartition des rôles</SectionTitle>
          <Card className="overflow-x-auto !p-3">
            <p className="mb-2 px-1 text-xs text-night/50 dark:text-white/50">Ordre alphabétique — sert uniquement à vérifier l’équilibre de la rotation, ce n’est pas un classement.</p>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-night/50 dark:text-white/50"><th className="px-1 py-1.5 font-semibold">Membre</th>{ROLE_KEYS.map((r) => <th key={r} className="px-1 py-1.5 text-center font-semibold" title={ROLES[r].label}>{ROLES[r].emoji}</th>)}<th className="px-1 py-1.5 text-center font-semibold">Total</th></tr></thead>
              <tbody>
                {stats.roleDistribution.map((d) => (
                  <tr key={d.memberId} className="border-t border-black/5 dark:border-white/10">
                    <td className="px-1 py-2 font-medium">{d.name}{d.removed && <span className="ml-1 text-xs text-night/40 dark:text-white/40">(retiré)</span>}</td>
                    {ROLE_KEYS.map((r) => <td key={r} className="px-1 py-2 text-center tabular-nums">{d.counts[r]}</td>)}
                    <td className="px-1 py-2 text-center font-semibold tabular-nums">{d.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <SectionTitle>Citations utilisées</SectionTitle>
          <Card className="!p-3">{stats.quotesUsed.length === 0 ? <p className="p-2 text-sm text-night/50 dark:text-white/50">Aucune citation validée.</p> : (
            <ul className="space-y-2">{[...stats.quotesUsed].reverse().map((q) => <li key={q.date} className="px-1 text-sm"><span className="text-night/45 dark:text-white/45">{formatShortDate(q.date)} · </span>{q.text}</li>)}</ul>
          )}</Card>

          <SectionTitle>Icebreakers réalisés</SectionTitle>
          <Card className="!p-3">{stats.icebreakersDone.length === 0 ? <p className="p-2 text-sm text-night/50 dark:text-white/50">Aucun icebreaker réalisé.</p> : (
            <ul className="space-y-2">{[...stats.icebreakersDone].reverse().map((q) => <li key={q.date} className="px-1 text-sm"><span className="text-night/45 dark:text-white/45">{formatShortDate(q.date)} · </span>{q.title}</li>)}</ul>
          )}</Card>
        </div>
      )}

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail ? formatShortDate(detail.id) : ''}>
        {detail && (() => {
          const s = moodStats(detail.mood);
          const ideasOf = ideas.filter((i) => i.meetingId === detail.id);
          const participants = detail.status === 'closed' ? detail.participants.map((p) => p.name) : [];
          const absents = detail.status === 'closed' ? detail.absents.map((p) => p.name) : detail.absentIds.map((id) => nameOf(id));
          return (
            <div className="space-y-4 text-[15px]">
              <p className="text-night/60 dark:text-white/60">{capitalizeFirst(formatLongDate(detail.id))} · {STATUS_LABEL[detail.status]}</p>
              <div><p className="font-semibold">Participants</p><p className="text-night/70 dark:text-white/70">{participants.length ? participants.join(', ') : '—'}</p></div>
              <div><p className="font-semibold">Absents</p><p className="text-night/70 dark:text-white/70">{absents.length ? absents.join(', ') : 'Aucun'}</p></div>
              <div><p className="font-semibold">Rôles {detail.rolesValidated ? '(validés)' : '(non validés)'}</p>
                <ul className="text-night/70 dark:text-white/70">{ROLE_KEYS.map((r) => <li key={r}>{ROLES[r].emoji} {ROLES[r].label} : {nameOf(detail.roles[r])}</li>)}</ul></div>
              <div><p className="font-semibold">Citation {detail.quoteValidated ? '' : '(non validée)'}</p><p className="text-night/70 dark:text-white/70">{QUOTE_BY_ID.get(currentQuoteId(detail))?.text}</p></div>
              <div><p className="font-semibold">Icebreaker {detail.icebreakerDone ? '(réalisé)' : '(non réalisé)'}</p><p className="text-night/70 dark:text-white/70">{ICEBREAKER_BY_ID.get(currentIcebreakerId(detail))?.title}</p></div>
              <div><p className="font-semibold">Mood Meter collectif</p><p className="text-night/70 dark:text-white/70">{s.count ? `${s.average!.toFixed(2)} / 5 · ${s.count} réponse(s) · répartition ${detail.mood.join(' / ')}` : 'Non mesuré'}</p></div>
              <div><p className="font-semibold">Questions surprises ({detail.surpriseIds.length})</p>
                <ul className="list-disc pl-5 text-night/70 dark:text-white/70">{detail.surpriseIds.map((id, i) => <li key={`${id}${i}`}>{QUESTION_BY_ID.get(id)?.text}</li>)}</ul></div>
              <div><p className="font-semibold">Idées enregistrées ({ideasOf.length})</p>
                <ul className="list-disc pl-5 text-night/70 dark:text-white/70">{ideasOf.map((i) => <li key={i.id}>{i.title} — {i.status}</li>)}</ul></div>
              {detail.notes && <div><p className="font-semibold">Notes</p><p className="whitespace-pre-wrap text-night/70 dark:text-white/70">{detail.notes}</p></div>}
            </div>
          );
        })()}
      </Sheet>
    </Screen>
  );
}
