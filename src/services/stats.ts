import { ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUOTE_BY_ID } from '../data/quotes';
import { ROLE_KEYS, type Meeting, type Member, type RoleKey } from '../models/types';
import { byDate, currentIcebreakerId, currentQuoteId } from './meetings';
import { moodStats } from './mood';

/**
 * Statistiques d'historique. Volontairement AUCUN classement de performance :
 * la répartition des rôles est présentée par ordre alphabétique, à titre
 * d'équilibre de la rotation uniquement.
 */
export interface HistoryStats {
  meetingsCount: number;
  roleDistribution: { memberId: string; name: string; counts: Record<RoleKey, number>; total: number; removed: boolean }[];
  lastAssignment: Record<RoleKey, { name: string; date: string } | null>;
  quotesUsed: { id: string; date: string; text: string }[];
  icebreakersDone: { id: string; date: string; title: string }[];
  moodSeries: { date: string; average: number; count: number }[];
}

export function nameResolver(members: Member[], meetings: Meeting[]) {
  const map = new Map<string, string>();
  for (const m of meetings) for (const p of [...m.participants, ...m.absents]) map.set(p.id, p.name);
  for (const m of members) map.set(m.id, m.name);
  return (id: string | null | undefined) => (id ? map.get(id) ?? 'Membre retiré' : '—');
}

export function computeStats(meetings: Meeting[], members: Member[]): HistoryStats {
  const sorted = [...meetings].sort(byDate);
  const nameOf = nameResolver(members, meetings);
  const dist = new Map<string, Record<RoleKey, number>>();
  const lastAssignment: HistoryStats['lastAssignment'] = { scribe: null, decision: null, timekeeper: null, coach: null };
  for (const m of members.filter((x) => !x.deleted)) dist.set(m.id, { scribe: 0, decision: 0, timekeeper: 0, coach: 0 });
  for (const m of sorted.filter((x) => x.rolesValidated)) {
    for (const r of ROLE_KEYS) {
      const id = m.roles[r];
      if (!id) continue;
      if (!dist.has(id)) dist.set(id, { scribe: 0, decision: 0, timekeeper: 0, coach: 0 });
      dist.get(id)![r] += 1;
      lastAssignment[r] = { name: nameOf(id), date: m.id };
    }
  }
  const deleted = new Set(members.filter((m) => m.deleted).map((m) => m.id));
  const roleDistribution = [...dist.entries()]
    .map(([memberId, counts]) => ({ memberId, name: nameOf(memberId), counts, total: ROLE_KEYS.reduce((a, r) => a + counts[r], 0), removed: deleted.has(memberId) || !members.some((m) => m.id === memberId) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return {
    meetingsCount: sorted.filter((m) => m.status === 'closed').length,
    roleDistribution,
    lastAssignment,
    quotesUsed: sorted.filter((m) => m.quoteValidated).map((m) => ({ id: currentQuoteId(m), date: m.id, text: QUOTE_BY_ID.get(currentQuoteId(m))?.text ?? 'Citation inconnue' })),
    icebreakersDone: sorted.filter((m) => m.icebreakerDone).map((m) => ({ id: currentIcebreakerId(m), date: m.id, title: ICEBREAKER_BY_ID.get(currentIcebreakerId(m))?.title ?? 'Icebreaker inconnu' })),
    moodSeries: sorted.map((m) => ({ date: m.id, s: moodStats(m.mood) })).filter((x) => x.s.count > 0).map((x) => ({ date: x.date, average: x.s.average!, count: x.s.count })),
  };
}
