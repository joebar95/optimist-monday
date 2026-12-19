import { ICEBREAKERS, ICEBREAKER_BY_ID } from '../data/icebreakers';
import { QUESTIONS, QUESTION_BY_ID } from '../data/questions';
import { QUOTES, QUOTE_BY_ID } from '../data/quotes';
import type { Icebreaker, Meeting, Member, Quote, RoleAssignment, SurpriseQuestion } from '../models/types';
import { pickNext } from './contentPicker';
import { emptyMood } from './mood';
import { computeRoles } from './rotation';

export const byDate = (a: Meeting, b: Meeting) => a.id.localeCompare(b.id);

export function eligibleMembers(members: Member[]): Member[] {
  return members.filter((m) => m.active && !m.deleted);
}

export function availableMemberIds(members: Member[], absentIds: string[]): string[] {
  const absent = new Set(absentIds);
  return eligibleMembers(members).filter((m) => !absent.has(m.id)).map((m) => m.id);
}

/** Historique des attributions validées des réunions antérieures à `beforeId`. */
export function validatedRoleHistory(meetings: Meeting[], beforeId: string): RoleAssignment[] {
  return meetings.filter((m) => m.id < beforeId && m.rolesValidated).sort(byDate).map((m) => m.roles);
}

export const currentQuoteId = (m: Meeting) => m.quoteTrail[m.quoteIndex] ?? m.quoteTrail[0];
export const currentIcebreakerId = (m: Meeting) => m.icebreakerTrail[m.icebreakerIndex] ?? m.icebreakerTrail[0];

export function proposeRoles(meetings: Meeting[], members: Member[], meetingId: string, absentIds: string[], shuffleCount: number, avoid?: RoleAssignment | null): RoleAssignment {
  return computeRoles({
    available: availableMemberIds(members, absentIds),
    history: validatedRoleHistory(meetings, meetingId),
    seed: `${meetingId}#${shuffleCount}`,
    shuffle: shuffleCount > 0,
    avoid,
  });
}

/** Citation : exclut les citations validées des autres réunions (cycle) et alterne les thèmes. */
export function proposeQuote(meetings: Meeting[], meetingId: string, trail: string[], seed: string): Quote {
  const others = meetings.filter((m) => m.id !== meetingId && m.quoteValidated).sort(byDate);
  const used = others.map(currentQuoteId);
  const recentGroups = [used[used.length - 1], trail[trail.length - 1]]
    .map((id) => (id ? QUOTE_BY_ID.get(id)?.theme : undefined)).filter((x): x is Quote['theme'] => !!x);
  return pickNext({ items: QUOTES, usedChrono: used, exclude: trail, groupOf: (q) => q.theme, recentGroups, seed });
}

/** Icebreaker : exclut ceux réalisés (cycle), alterne les catégories et évite les mécaniques similaires. */
export function proposeIcebreaker(meetings: Meeting[], meetingId: string, trail: string[], seed: string): Icebreaker {
  const done = meetings.filter((m) => m.id !== meetingId && m.icebreakerDone).sort(byDate).map(currentIcebreakerId);
  const doneItems = done.map((id) => ICEBREAKER_BY_ID.get(id)).filter((x): x is Icebreaker => !!x);
  const trailItems = trail.map((id) => ICEBREAKER_BY_ID.get(id)).filter((x): x is Icebreaker => !!x);
  const recentGroups = [doneItems[doneItems.length - 1]?.category, trailItems[trailItems.length - 1]?.category].filter((x): x is Icebreaker['category'] => !!x);
  const recentFamilies = [...doneItems.slice(-8), ...trailItems].map((b) => b.family);
  return pickNext({ items: ICEBREAKERS, usedChrono: done, exclude: trail, groupOf: (b) => b.category, recentGroups, familyOf: (b) => b.family, recentFamilies, seed });
}

/** Question surprise : anti-répétition sur l'ensemble des réunions, thème différent du précédent. */
export function proposeQuestion(meetings: Meeting[], meetingId: string, seed: string): SurpriseQuestion {
  const sorted = [...meetings].sort(byDate);
  const used = sorted.flatMap((m) => m.surpriseIds);
  const current = meetings.find((m) => m.id === meetingId)?.surpriseIds ?? [];
  const last = used[used.length - 1];
  const lastTheme = last ? QUESTION_BY_ID.get(last)?.theme : undefined;
  return pickNext({ items: QUESTIONS, usedChrono: used, exclude: current, groupOf: (q) => q.theme, recentGroups: lastTheme ? [lastTheme] : [], seed });
}

export function createMeeting(id: string, meetings: Meeting[], members: Member[], nowIso = new Date().toISOString()): Meeting {
  const others = meetings.filter((m) => m.id !== id);
  const quote = proposeQuote(others, id, [], `${id}|quote|0`);
  const ice = proposeIcebreaker(others, id, [], `${id}|ice|0`);
  return {
    id,
    status: 'prepared',
    absentIds: [],
    roles: proposeRoles(others, members, id, [], 0),
    rolesValidated: false,
    shuffleCount: 0,
    quoteTrail: [quote.id],
    quoteIndex: 0,
    quoteValidated: false,
    icebreakerTrail: [ice.id],
    icebreakerIndex: 0,
    icebreakerDone: false,
    mood: emptyMood(),
    surpriseIds: [],
    participants: [],
    absents: [],
    step: 0,
    notes: '',
    createdAt: nowIso,
  };
}

/** Normalise un enregistrement (données anciennes ou importées) vers le schéma courant. */
export function normalizeMeeting(raw: Partial<Meeting> & { id: string; quoteId?: string; icebreakerId?: string }): Meeting {
  const mood = Array.isArray(raw.mood) && raw.mood.length === 5 ? (raw.mood.map((n) => Math.max(0, Math.floor(Number(n) || 0))) as Meeting['mood']) : emptyMood();
  const quoteTrail = raw.quoteTrail?.length ? raw.quoteTrail : raw.quoteId ? [raw.quoteId] : [];
  const icebreakerTrail = raw.icebreakerTrail?.length ? raw.icebreakerTrail : raw.icebreakerId ? [raw.icebreakerId] : [];
  return {
    id: raw.id,
    status: raw.status ?? 'prepared',
    absentIds: raw.absentIds ?? [],
    roles: { scribe: null, decision: null, timekeeper: null, coach: null, ...(raw.roles ?? {}) },
    rolesValidated: !!raw.rolesValidated,
    shuffleCount: raw.shuffleCount ?? 0,
    quoteTrail,
    quoteIndex: Math.min(Math.max(0, raw.quoteIndex ?? quoteTrail.length - 1), Math.max(0, quoteTrail.length - 1)),
    quoteValidated: !!raw.quoteValidated,
    icebreakerTrail,
    icebreakerIndex: Math.min(Math.max(0, raw.icebreakerIndex ?? icebreakerTrail.length - 1), Math.max(0, icebreakerTrail.length - 1)),
    icebreakerDone: !!raw.icebreakerDone,
    mood,
    surpriseIds: raw.surpriseIds ?? [],
    participants: raw.participants ?? [],
    absents: raw.absents ?? [],
    step: raw.step ?? 0,
    startedAt: raw.startedAt,
    closedAt: raw.closedAt,
    notes: raw.notes ?? '',
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function closeMeetingSnapshot(meeting: Meeting, members: Member[], nowIso = new Date().toISOString()): Meeting {
  const absent = new Set(meeting.absentIds);
  const elig = eligibleMembers(members);
  return {
    ...meeting,
    status: 'closed',
    closedAt: nowIso,
    participants: elig.filter((m) => !absent.has(m.id)).map((m) => ({ id: m.id, name: m.name })),
    absents: members.filter((m) => absent.has(m.id)).map((m) => ({ id: m.id, name: m.name })),
  };
}
