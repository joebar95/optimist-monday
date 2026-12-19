import { describe, expect, it } from 'vitest';
import { addMood, emptyMood, moodStats, removeMood } from '../src/services/mood';
import { changeIdeaStatus, createIdea, editIdea, filterIdeas } from '../src/services/ideas';
import { addDays, countdownTo, formatLongDate, nextMeetingDate, parisWallTimeToDate, weekdayOf } from '../src/utils/date';

describe('Mood Meter collectif (anonyme)', () => {
  it('calcule moyenne, nombre et répartition', () => {
    let c = emptyMood();
    for (const v of [5, 4, 4, 3, 5, 2, 4, 5, 3]) c = addMood(c, v);
    const s = moodStats(c);
    expect(s.count).toBe(9);
    expect(s.average).toBeCloseTo(35 / 9, 2);
    expect(s.distribution.reduce((a, b) => a + b)).toBeCloseTo(100, 0);
    expect(s.label).toBe('Bonne');
  });
  it('ignore les valeurs hors échelle et ne descend jamais sous zéro', () => {
    let c = addMood(emptyMood(), 7);
    expect(moodStats(c).count).toBe(0);
    c = removeMood(c, 3);
    expect(c).toEqual([0, 0, 0, 0, 0]);
    expect(moodStats(c).average).toBeNull();
  });
  it('ne stocke aucun nom : uniquement 5 compteurs', () => {
    const c = addMood(emptyMood(), 4);
    expect(c).toEqual([0, 0, 0, 1, 0]);
  });
});

describe("Parking des idées", () => {
  it('création rapide, modification, statut et historique', () => {
    const t0 = new Date('2027-01-04T09:40:00Z');
    const i = createIdea({ title: '  Automatiser le reporting  ', category: 'Digital & Data' }, t0);
    expect(i.title).toBe('Automatiser le reporting');
    expect(i.status).toBe('Nouvelle');
    const j = changeIdeaStatus(i, 'En cours', new Date('2027-01-11T09:40:00Z'));
    expect(j.history.map((h) => h.status)).toEqual(['Nouvelle', 'En cours']);
    const k = editIdea(j, { description: 'Power BI', status: 'Réalisée' });
    expect(k.status).toBe('Réalisée');
    expect(k.history.length).toBe(3);
    expect(() => createIdea({ title: '   ' })).toThrow();
  });
  it('recherche (insensible aux accents) et filtres', () => {
    const a = createIdea({ title: 'Réduire les ressaisies', category: 'Lean' });
    const b = createIdea({ title: 'Assistant IA documentation', category: 'Innovation', status: 'À approfondir' });
    expect(filterIdeas([a, b], { search: 'reduire' }).map((x) => x.id)).toEqual([a.id]);
    expect(filterIdeas([a, b], { category: 'Innovation' }).map((x) => x.id)).toEqual([b.id]);
    expect(filterIdeas([a, b], { status: 'À approfondir' }).length).toBe(1);
    expect(filterIdeas([a, b], { category: 'Toutes', status: 'Tous' }).length).toBe(2);
  });
});

describe('Dates (Europe/Paris)', () => {
  it('prochain lundi depuis un samedi', () => {
    expect(nextMeetingDate(new Date('2026-12-19T15:53:00Z'))).toBe('2026-12-21');
  });
  it("changement d'année", () => {
    expect(nextMeetingDate(new Date('2026-12-30T10:00:00Z'))).toBe('2027-01-04');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(weekdayOf('2027-01-04')).toBe(1);
    expect(formatLongDate('2027-01-04')).toBe('lundi 4 janvier 2027');
  });
  it("le lundi matin, la réunion du jour reste la prochaine jusqu'à sa fin", () => {
    expect(nextMeetingDate(new Date('2027-01-04T07:00:00Z'))).toBe('2027-01-04'); // 08:00 Paris
    expect(nextMeetingDate(new Date('2027-01-04T15:00:00Z'))).toBe('2027-01-11'); // 16:00 Paris
  });
  it("09h30 Paris gère l'heure d'hiver et l'heure d'été", () => {
    expect(parisWallTimeToDate('2027-01-04', '09:30').toISOString()).toBe('2027-01-04T08:30:00.000Z');
    expect(parisWallTimeToDate('2027-03-29', '09:30').toISOString()).toBe('2027-03-29T07:30:00.000Z');
  });
  it('compte à rebours', () => {
    const c = countdownTo(new Date('2026-12-21T08:30:00Z'), new Date('2026-12-19T15:53:00Z'));
    expect(c).toMatchObject({ days: 1, hours: 16, minutes: 37, past: false });
  });
});
