import { describe, expect, it } from 'vitest';
import { defaultMembers } from '../src/data/defaults';
import { ROLE_KEYS, type Meeting, type RoleAssignment } from '../src/models/types';
import { computeRoles, sameAssignment, setRoleWithSwap, swapRoles } from '../src/services/rotation';
import { createMeeting, proposeRoles, validatedRoleHistory } from '../src/services/meetings';
import { addDays } from '../src/utils/date';

const IDS = defaultMembers().map((m) => m.id);
const assigned = (a: RoleAssignment) => ROLE_KEYS.map((r) => a[r]).filter(Boolean) as string[];

function simulate(weeks: number, absences: (w: number) => string[] = () => []) {
  const history: RoleAssignment[] = [];
  for (let w = 0; w < weeks; w++) {
    const absent = new Set(absences(w));
    history.push(computeRoles({ available: IDS.filter((id) => !absent.has(id)), history, seed: `2027-W${w}#0` }));
  }
  return history;
}

describe('Rotation intelligente des rôles', () => {
  it('attribue 4 rôles à 4 personnes différentes', () => {
    const a = computeRoles({ available: IDS, history: [], seed: 's' });
    expect(new Set(assigned(a)).size).toBe(4);
  });

  it('est équitable sur 52 semaines (total et par rôle)', () => {
    const h = simulate(52);
    const total = new Map<string, number>(IDS.map((id) => [id, 0]));
    const perRole = new Map<string, number>();
    h.forEach((a) => ROLE_KEYS.forEach((r) => {
      total.set(a[r]!, total.get(a[r]!)! + 1);
      perRole.set(`${a[r]}|${r}`, (perRole.get(`${a[r]}|${r}`) ?? 0) + 1);
    }));
    const t = [...total.values()];
    expect(t.reduce((x, y) => x + y)).toBe(208);
    expect(Math.max(...t) - Math.min(...t)).toBeLessThanOrEqual(1);
    for (const r of ROLE_KEYS) {
      const c = IDS.map((id) => perRole.get(`${id}|${r}`) ?? 0);
      expect(Math.max(...c) - Math.min(...c)).toBeLessThanOrEqual(2);
    }
  });

  it('évite les répétitions rapprochées (jamais le même rôle deux semaines de suite)', () => {
    const h = simulate(52);
    for (let w = 1; w < h.length; w++) for (const r of ROLE_KEYS) expect(h[w][r]).not.toBe(h[w - 1][r]);
    // Personne n'enchaîne trois semaines consécutives avec un rôle
    for (let w = 2; w < h.length; w++) for (const id of IDS) {
      const streak = [h[w - 2], h[w - 1], h[w]].every((a) => assigned(a).includes(id));
      expect(streak).toBe(false);
    }
  });

  it('prend en compte les absences et favorise ensuite les moins sollicités', () => {
    const h = simulate(10, (w) => (w < 6 ? ['m1', 'm2'] : []));
    for (let w = 0; w < 6; w++) expect(assigned(h[w])).not.toContain('m1');
    const after = h.slice(6).flatMap(assigned);
    expect(after.filter((id) => id === 'm1').length).toBeGreaterThanOrEqual(2);
  });

  it('gère moins de 4 présents sans doublon', () => {
    const a = computeRoles({ available: ['m1', 'm2', 'm3'], history: [], seed: 'x' });
    expect(assigned(a).length).toBe(3);
    expect(new Set(assigned(a)).size).toBe(3);
    expect(computeRoles({ available: [], history: [], seed: 'x' })).toEqual({ scribe: null, decision: null, timekeeper: null, coach: null });
  });

  it('est déterministe à graine et historique identiques (réouverture)', () => {
    const a = computeRoles({ available: IDS, history: [], seed: '2027-01-04#0' });
    const b = computeRoles({ available: [...IDS].reverse(), history: [], seed: '2027-01-04#0' });
    expect(a).toEqual(b);
  });

  it('« Mélanger » produit une attribution différente', () => {
    const base = computeRoles({ available: IDS, history: [], seed: 'd#0' });
    for (let i = 1; i <= 20; i++) {
      const s = computeRoles({ available: IDS, history: [], seed: `d#${i}`, shuffle: true, avoid: base });
      expect(sameAssignment(s, base)).toBe(false);
      expect(new Set(assigned(s)).size).toBe(4);
    }
  });

  it('modification manuelle : remplacement, échange et unicité', () => {
    const a: RoleAssignment = { scribe: 'm1', decision: 'm2', timekeeper: 'm3', coach: 'm4' };
    expect(setRoleWithSwap(a, 'scribe', 'm3')).toEqual({ scribe: 'm3', decision: 'm2', timekeeper: 'm1', coach: 'm4' });
    expect(setRoleWithSwap(a, 'coach', 'm9')).toEqual({ ...a, coach: 'm9' });
    expect(swapRoles(a, 'decision', 'coach')).toEqual({ scribe: 'm1', decision: 'm4', timekeeper: 'm3', coach: 'm2' });
  });

  it("seules les attributions validées alimentent l'historique", () => {
    const members = defaultMembers();
    let meetings: Meeting[] = [];
    let day = '2027-01-04';
    for (let w = 0; w < 6; w++) {
      const m = createMeeting(day, meetings, members);
      meetings.push({ ...m, rolesValidated: w % 2 === 0 });
      day = addDays(day, 7);
    }
    expect(validatedRoleHistory(meetings, '2099-01-01').length).toBe(3);
    // Une redistribution provisoire ne modifie pas l'historique
    const before = validatedRoleHistory(meetings, '2099-01-01');
    meetings = meetings.map((m, i) => (i === 1 ? { ...m, roles: proposeRoles(meetings, members, m.id, [], 3, m.roles) } : m));
    expect(validatedRoleHistory(meetings, '2099-01-01')).toEqual(before);
  });
});
