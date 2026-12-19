# Documentation technique — OptiMIST Monday v1.0.0

## 1. Choix d'architecture
| Sujet | Choix | Raison |
|---|---|---|
| Type d'app | PWA (React 18 + TypeScript + Vite 6) | Installable sur iPhone sans App Store ni Xcode, mises à jour sans réinstallation |
| Style | Tailwind CSS 3, polices système Apple (SF) | Rendu natif, aucune police externe (hors ligne) |
| Animations | `motion` (ex-Framer Motion) | Transitions fluides, respect de `prefers-reduced-motion` |
| Données | IndexedDB via `idb` | Local First, volumineux, transactionnel |
| Hors ligne | Service Worker écrit à la main, pré-cache généré au build | Contrôle total du cycle de mise à jour |
| Routage | Ancres `#/chemin` | Aucun 404 sur GitHub Pages, fonctionne hors ligne |
| Hébergement | GitHub Pages + GitHub Actions | Gratuit, sans serveur |

Aucun backend, aucun compte, aucun service payant, aucune requête réseau vers un tiers.

## 2. Arborescence `src/`
- `models/types.ts` — types, rôles, catégories, statuts, `DATA_SCHEMA_VERSION`.
- `data/` — `quotes.ts` (104), `icebreakers.ts` (52), `questions.ts` (88), `defaults.ts` (9 membres).
- `services/rotation.ts` — rotation des rôles. `contentPicker.ts` — anti-répétition générique. `meetings.ts` — création/normalisation des réunions, propositions. `mood.ts`, `ideas.ts`, `stats.ts`.
- `services/db.ts` — ouverture IndexedDB + migrations de structure. `repository.ts` — accès aux données + migrations d'enregistrements. `backup.ts` — export, validation, migration des fichiers. `swRegister.ts` — Service Worker et mises à jour.
- `hooks/useStore.tsx` — état applicatif (contexte React) : chaque action met à jour l'état **et** écrit immédiatement dans IndexedDB.
- `components/`, `pages/` — interface.

## 3. Modèle de données (IndexedDB `optimist-monday`)
| Magasin | Clé | Contenu |
|---|---|---|
| `members` | `id` | nom, `active`, `deleted` (suppression logique) |
| `meetings` | `id` = date du lundi `AAAA-MM-JJ` | statut, absences, rôles + `rolesValidated`, `shuffleCount`, trace des citations/icebreakers proposés + index courant + validation, Mood (`[n1..n5]`), questions tirées, instantané participants/absents à la clôture, notes |
| `ideas` | `id` | titre, description, date, catégorie, statut, `meetingId`, historique des statuts |
| `kv` | `key` | `settings`, `favorites`, `schemaVersion`, `initialised`, `lastMigration` |

Le Mood Meter ne stocke que 5 compteurs : aucun lien possible avec une personne.

## 4. Rotation intelligente des rôles (`services/rotation.ts`)
Pour chaque couple (membre disponible, rôle), coût =
`6 × fois où il a tenu CE rôle + 4 × total de rôles tenus + pénalité de récence sur ce rôle (60/28/12/5 pour 1/2/3/4 semaines) + pénalité s'il avait un rôle la semaine précédente (14) ou il y a deux semaines (5) + bruit déterministe`.

L'affectation globale de coût minimal est trouvée par recherche exhaustive (P(9,4) = 3 024 combinaisons) → une seule attribution par personne. Seules les attributions **validées** des réunions **antérieures** constituent l'historique. Le bruit est dérivé de la graine `date#compteurDeMélange` : même graine + même historique = même résultat ; « Mélanger » incrémente le compteur, amplifie le bruit et écarte l'attribution courante. La réunion préparée est **stockée** : une réouverture ne recalcule rien.

Résultats mesurés sur 52 semaines, 9 membres : écart max de 1 rôle au total entre deux personnes, ≤ 2 par rôle, jamais le même rôle deux semaines de suite, jamais trois semaines consécutives avec un rôle.

## 5. Anti-répétition (`services/contentPicker.ts`)
1. Cycle : éléments déjà **validés** (citation) / **réalisés** (icebreaker) / **tirés** (question) depuis le dernier parcours complet → exclus.
2. Alternance : thème/catégorie du précédent écarté.
3. Icebreakers : mécaniques similaires (`family`) des 8 dernières séances écartées.
Chaque filtre se relâche s'il viderait la liste. Les propositions non validées ne consomment rien.

## 6. Dates
Tout est calculé en **Europe/Paris** via `Intl` (indépendant du fuseau de l'appareil), heure d'été comprise. La réunion du jour reste « la prochaine » le lundi jusqu'à 09h30 + 3 h ; une réunion en cours reste courante tant qu'elle n'est pas clôturée.

## 7. Persistance, versions et migrations
- `DB_VERSION` (structure) : migrations **additives** dans `openDatabase()` (`if (oldVersion < N)`), jamais de suppression de magasin.
- `DATA_SCHEMA_VERSION` (contenu) : au démarrage, si la version stockée est inférieure, `migrateRecords()` normalise tous les enregistrements sans rien supprimer et journalise `lastMigration`.
- Fichiers d'export : `schemaVersion` + table `MIGRATIONS` dans `backup.ts` ; un fichier plus récent que l'app est refusé.
- `navigator.storage.persist()` est demandé au lancement (affiché dans Paramètres).

**Faire évoluer le schéma** : incrémenter `DATA_SCHEMA_VERSION`, compléter `normalizeMeeting/normalizeIdea/normalizeMember`, ajouter `MIGRATIONS[ancienne]`, ajouter un test dans `tests/storage.test.ts`.

## 8. Service Worker et mises à jour
- `sw/sw-template.js` → `dist/sw.js` (plugin dans `vite.config.ts`) : liste exhaustive des fichiers à pré-cacher + version = hash du contenu.
- Installation : pré-cache complet. Requêtes : navigation → `index.html` en cache ; ressources → cache (`ignoreSearch`, `ignoreVary`) puis réseau. Activation : suppression des seuls anciens caches `optimist-monday-*`. **IndexedDB n'est jamais touchée.**
- Pas de `skipWaiting` automatique : `swRegister.ts` détecte la version en attente → bandeau « Mettre à jour » (masqué pendant une réunion en cours ; disponible dans Paramètres) → message `SKIP_WAITING` → rechargement contrôlé.
- Vérifications : au retour au premier plan et toutes les heures.

## 9. GitHub Pages
`base: '/optimist-monday/'` (Vite), `start_url`/`scope` du manifest, Service Worker enregistré avec `scope` = base, `public/404.html` redirige toute URL inconnue vers l'application. `scripts/verify-build.mjs` contrôle à chaque build : chemins, manifest, icônes, pré-cache exhaustif, absence de jeton.

## 10. Ajouter du contenu
- Citation : ajouter une ligne dans `RAW` de `data/quotes.ts` (≤ 25 mots ; auteur **uniquement** si l'attribution est certaine, sinon laisser vide → « Collection OptiMIST »). Les identifiants sont positionnels : **ajouter en fin de liste uniquement** pour ne pas fausser l'historique.
- Icebreaker : même règle, ajout en fin de `RAW` uniquement.
- Question : ajouter en fin de la liste du thème concerné (les identifiants sont calculés par thème, les autres ne bougent pas).
- Les tests vérifient les contraintes (nombre, longueur, unicité, champs).

## 11. Icônes
`scripts/generate-icons.mjs` (nécessite `sharp`, non inclus dans les dépendances) régénère `public/icons` et les 12 écrans de lancement `public/splash`.
