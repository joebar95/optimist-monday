import { describe, expect, it } from 'vitest';
import { ICEBREAKERS, ICEBREAKER_BY_ID } from '../src/data/icebreakers';
import { QUESTIONS } from '../src/data/questions';
import { QUOTES, QUOTE_BY_ID } from '../src/data/quotes';
import { defaultMembers } from '../src/data/defaults';
import type { Meeting } from '../src/models/types';
import { currentCycle, pickNext } from '../src/services/contentPicker';
import { createMeeting, currentIcebreakerId, currentQuoteId, proposeQuestion, proposeQuote } from '../src/services/meetings';
import { addDays } from '../src/utils/date';

const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

describe('Bibliothèques de contenus', () => {
  it('au moins 100 citations courtes, uniques, en français', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(QUOTES.map((q) => q.text)).size).toBe(QUOTES.length);
    for (const q of QUOTES) expect(words(q.text)).toBeLessThanOrEqual(25);
    expect(new Set(QUOTES.map((q) => q.theme)).size).toBe(10);
  });
  it('au moins 50 icebreakers complets et conformes (≤ 10 min)', () => {
    expect(ICEBREAKERS.length).toBeGreaterThanOrEqual(50);
    for (const b of ICEBREAKERS) {
      expect(b.title && b.category && b.objective && b.instruction && b.conclusion).toBeTruthy();
      expect(b.steps.length).toBeGreaterThanOrEqual(2);
      expect(b.duration).toBeLessThanOrEqual(10);
    }
    expect(new Set(ICEBREAKERS.map((b) => b.category)).size).toBe(7);
    expect(new Set(ICEBREAKERS.map((b) => b.title)).size).toBe(ICEBREAKERS.length);
  });
  it('au moins 80 questions surprises uniques sur 8 thèmes', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(80);
    expect(new Set(QUESTIONS.map((q) => q.text)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.theme)).size).toBe(8);
  });
});

function simulateYear(weeks: number) {
  const members = defaultMembers();
  const meetings: Meeting[] = [];
  let day = '2026-12-28';
  for (let w = 0; w < weeks; w++) {
    const m = createMeeting(day, meetings, members);
    meetings.push({ ...m, quoteValidated: true, icebreakerDone: true, rolesValidated: true, status: 'closed' });
    day = addDays(day, 7);
  }
  return meetings;
}

describe('Anti-répétition', () => {
  it("aucune citation répétée avant d'avoir parcouru la bibliothèque, thèmes alternés", () => {
    const meetings = simulateYear(QUOTES.length);
    const ids = meetings.map(currentQuoteId);
    expect(new Set(ids).size).toBe(QUOTES.length);
    for (let i = 1; i < ids.length; i++) {
      const same = QUOTE_BY_ID.get(ids[i])!.theme === QUOTE_BY_ID.get(ids[i - 1])!.theme;
      if (same) expect(i).toBeGreaterThan(QUOTES.length - 12); // tolérance en fin de cycle seulement
    }
  });
  it('recommence un nouveau cycle après parcours complet', () => {
    const lib = new Set(['a', 'b', 'c']);
    expect([...currentCycle(['a', 'b', 'c', 'a'], lib)]).toEqual(['a']);
    const pick = pickNext({ items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], usedChrono: ['a', 'b', 'c', 'a', 'b'], seed: 's' });
    expect(pick.id).toBe('c');
  });
  it('icebreakers : pas de répétition sur 50 semaines, catégories et mécaniques alternées', () => {
    const meetings = simulateYear(50);
    const ids = meetings.map(currentIcebreakerId);
    expect(new Set(ids).size).toBe(50);
    let sameCat = 0;
    for (let i = 1; i < ids.length; i++) if (ICEBREAKER_BY_ID.get(ids[i])!.category === ICEBREAKER_BY_ID.get(ids[i - 1])!.category) sameCat++;
    expect(sameCat).toBeLessThanOrEqual(3);
  });
  it("citation suivante / précédente : la trace évite les doublons dans la même réunion", () => {
    const m = createMeeting('2027-01-04', [], defaultMembers());
    const trail = [...m.quoteTrail];
    for (let i = 1; i < 15; i++) trail.push(proposeQuote([], m.id, trail, `${m.id}|q|${i}`).id);
    expect(new Set(trail).size).toBe(15);
  });
  it('questions surprises : aucune répétition avant épuisement', () => {
    const meeting = createMeeting('2027-01-04', [], defaultMembers());
    const meetings = [meeting];
    const drawn: string[] = [];
    for (let i = 0; i < QUESTIONS.length; i++) {
      const q = proposeQuestion(meetings, meeting.id, `s${i}`);
      drawn.push(q.id);
      meeting.surpriseIds.push(q.id);
    }
    expect(new Set(drawn).size).toBe(QUESTIONS.length);
  });
});
