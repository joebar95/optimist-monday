import { stableRandom } from '../utils/random';

/**
 * Sélection anti-répétition générique.
 *  1. On reconstitue le « cycle » courant : les éléments déjà utilisés depuis le dernier
 *     parcours complet de la bibliothèque. Ils sont exclus jusqu'à épuisement.
 *  2. On écarte les groupes (thème / catégorie) utilisés récemment pour alterner.
 *  3. On écarte les familles d'activités similaires récentes (icebreakers).
 *  4. Choix déterministe à graine égale.
 * Chaque filtre est relâché s'il viderait la liste des candidats.
 */
export interface PickOptions<T extends { id: string }> {
  items: T[];
  usedChrono: string[];
  exclude?: string[];
  groupOf?: (item: T) => string;
  recentGroups?: string[];
  familyOf?: (item: T) => string;
  recentFamilies?: string[];
  seed: string;
}

export function currentCycle(usedChrono: string[], libraryIds: Set<string>): Set<string> {
  const cycle = new Set<string>();
  for (const id of usedChrono) {
    if (!libraryIds.has(id)) continue;
    cycle.add(id);
    if (cycle.size >= libraryIds.size) cycle.clear();
  }
  return cycle;
}

export function pickNext<T extends { id: string }>(o: PickOptions<T>): T {
  if (o.items.length === 0) throw new Error('Bibliothèque vide');
  const ids = new Set(o.items.map((i) => i.id));
  const cycle = currentCycle(o.usedChrono, ids);
  const exclude = new Set(o.exclude ?? []);
  const narrow = (list: T[], keep: (t: T) => boolean) => {
    const f = list.filter(keep);
    return f.length ? f : list;
  };
  let candidates = narrow(o.items, (t) => !exclude.has(t.id));
  candidates = narrow(candidates, (t) => !cycle.has(t.id));
  if (o.groupOf && o.recentGroups?.length) {
    const g = new Set(o.recentGroups);
    candidates = narrow(candidates, (t) => !g.has(o.groupOf!(t)));
  }
  if (o.familyOf && o.recentFamilies?.length) {
    const f = new Set(o.recentFamilies);
    candidates = narrow(candidates, (t) => !f.has(o.familyOf!(t)));
  }
  return [...candidates].sort((a, b) => stableRandom(`${o.seed}|${a.id}`) - stableRandom(`${o.seed}|${b.id}`))[0];
}
