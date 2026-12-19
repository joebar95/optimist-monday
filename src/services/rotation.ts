import { ROLE_KEYS, type RoleAssignment, type RoleKey } from '../models/types';
import { stableRandom } from '../utils/random';

/**
 * Rotation intelligente des rôles.
 *
 * Pour chaque couple (membre, rôle) on calcule un coût :
 *  - nombre de fois où le membre a tenu CE rôle (équilibre par rôle) ;
 *  - nombre total de rôles tenus (favorise les moins sollicités) ;
 *  - pénalité de récence sur ce rôle (évite les répétitions rapprochées) ;
 *  - pénalité si le membre avait un rôle à la réunion précédente ;
 *  - un léger bruit déterministe (graine) pour départager les égalités.
 * On retient ensuite l'affectation globale de coût minimal (recherche exhaustive :
 * une seule attribution par personne). Même graine + même historique = même résultat.
 */

export const ROLE_PRIORITY: RoleKey[] = ['scribe', 'timekeeper', 'decision', 'coach'];

export interface RotationInput {
  /** Identifiants des membres disponibles (actifs, non supprimés, présents). */
  available: string[];
  /** Attributions VALIDÉES des réunions précédentes, de la plus ancienne à la plus récente. */
  history: RoleAssignment[];
  /** Graine : identifiant de réunion + compteur de redistribution. */
  seed: string;
  /** Redistribution : amplitude de variation plus forte. */
  shuffle?: boolean;
  /** Attribution à éviter (résultat précédent lors d'un « Mélanger »). */
  avoid?: RoleAssignment | null;
}

export interface MemberLoad { total: number; perRole: Record<RoleKey, number>; lastAny: number; lastRole: Record<RoleKey, number> }

export function computeLoads(ids: string[], history: RoleAssignment[]): Map<string, MemberLoad> {
  const loads = new Map<string, MemberLoad>();
  const get = (id: string) => {
    let l = loads.get(id);
    if (!l) {
      l = { total: 0, perRole: { scribe: 0, decision: 0, timekeeper: 0, coach: 0 }, lastAny: -1, lastRole: { scribe: -1, decision: -1, timekeeper: -1, coach: -1 } };
      loads.set(id, l);
    }
    return l;
  };
  ids.forEach(get);
  history.forEach((h, index) => {
    for (const r of ROLE_KEYS) {
      const id = h[r];
      if (!id) continue;
      const l = get(id);
      l.total += 1; l.perRole[r] += 1; l.lastAny = index; l.lastRole[r] = index;
    }
  });
  return loads;
}

const ROLE_RECENCY = [0, 60, 28, 12, 5];
const ANY_RECENCY = [0, 14, 5];

export function assignmentCost(load: MemberLoad, role: RoleKey, n: number): number {
  let cost = 6 * load.perRole[role] + 4 * load.total;
  if (load.lastRole[role] >= 0) cost += ROLE_RECENCY[n - load.lastRole[role]] ?? 0;
  if (load.lastAny >= 0) cost += ANY_RECENCY[n - load.lastAny] ?? 0;
  return cost;
}

export function emptyAssignment(): RoleAssignment {
  return { scribe: null, decision: null, timekeeper: null, coach: null };
}

export function sameAssignment(a: RoleAssignment | null | undefined, b: RoleAssignment | null | undefined): boolean {
  if (!a || !b) return false;
  return ROLE_KEYS.every((r) => a[r] === b[r]);
}

export function computeRoles(input: RotationInput): RoleAssignment {
  const ids = Array.from(new Set(input.available)).sort();
  const result = emptyAssignment();
  if (ids.length === 0) return result;
  const n = input.history.length;
  const loads = computeLoads(ids, input.history);
  const roles = ROLE_PRIORITY.slice(0, Math.min(4, ids.length));
  const amplitude = input.shuffle ? 10 : 0.9;
  const cost = new Map<string, number>();
  for (const id of ids) for (const r of roles) {
    cost.set(`${id}|${r}`, assignmentCost(loads.get(id)!, r, n) + stableRandom(`${input.seed}|${id}|${r}`) * amplitude);
  }

  let best: { c: number; pick: string[] } | null = null;
  let second: { c: number; pick: string[] } | null = null;
  const pick: string[] = [];
  const used = new Set<string>();
  const avoidKey = input.avoid ? roles.map((r) => input.avoid![r] ?? '').join('|') : null;

  const dfs = (depth: number, acc: number) => {
    if (second && acc >= second.c && best && acc >= best.c) return;
    if (depth === roles.length) {
      const cand = { c: acc, pick: [...pick] };
      if (!best || acc < best.c) { second = best; best = cand; }
      else if (!second || acc < second.c) second = cand;
      return;
    }
    for (const id of ids) {
      if (used.has(id)) continue;
      used.add(id); pick.push(id);
      dfs(depth + 1, acc + cost.get(`${id}|${roles[depth]}`)!);
      pick.pop(); used.delete(id);
    }
  };
  dfs(0, 0);

  let chosen = best as { c: number; pick: string[] } | null;
  if (chosen && avoidKey !== null && chosen.pick.join('|') === avoidKey && second) chosen = second;
  if (chosen) roles.forEach((r, i) => { result[r] = chosen!.pick[i]; });
  return result;
}

/** Affecte un membre à un rôle ; s'il tenait déjà un autre rôle, les deux rôles sont échangés. */
export function setRoleWithSwap(current: RoleAssignment, role: RoleKey, memberId: string | null): RoleAssignment {
  const next = { ...current };
  const previousHolder = next[role];
  if (memberId) {
    const otherRole = ROLE_KEYS.find((r) => r !== role && next[r] === memberId);
    if (otherRole) next[otherRole] = previousHolder;
  }
  next[role] = memberId;
  return next;
}

export function swapRoles(current: RoleAssignment, a: RoleKey, b: RoleKey): RoleAssignment {
  const next = { ...current };
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
