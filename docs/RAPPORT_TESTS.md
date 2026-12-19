# Rapport de tests — v1.0.0 (19/12/2026)

## 1. Tests automatisés (`npm test`) — 45 tests, 6 fichiers, tous réussis
| Fichier | Couverture |
|---|---|
| `rotation.test.ts` (9) | 4 personnes distinctes ; **équité sur 52 semaines** (écart total ≤ 1, par rôle ≤ 2) ; pas de répétition rapprochée ; **absences** ; moins de 4 présents ; déterminisme (**réouverture**) ; « Mélanger » différent ; **modification manuelle** (remplacement, échange) ; seules les attributions validées comptent |
| `content.test.ts` (8) | ≥ 100 citations ≤ 25 mots, 10 thèmes ; ≥ 50 icebreakers complets ≤ 10 min, 7 catégories ; ≥ 80 questions, 8 thèmes ; **anti-répétition** citations (cycle complet de 104 semaines, alternance des thèmes), icebreakers (50 semaines sans doublon), questions (88 tirages sans doublon), nouveau cycle |
| `mood-ideas-date.test.ts` (10) | **Mood Meter** (moyenne, répartition, bornes, anonymat) ; **Parking des idées** (création, statut, historique, recherche, filtres) ; prochain lundi, **changement d'année**, lundi matin, heure d'été/hiver, compte à rebours |
| `storage.test.ts` (8) | IndexedDB : membres préconfigurés ; **persistance après fermeture/réouverture** ; réunion préparée inchangée ; suppression d'un membre sans perte d'historique ; **migration des données** ; **sauvegarde → restauration** à l'identique ; refus des fichiers invalides ; migration d'un ancien format |
| `offline-sw.test.ts` (5) | Service Worker réel exécuté en bac à sable : pré-cache, **réponses sans réseau**, non-interception des requêtes externes, mise à jour à la demande et nettoyage des anciens caches, aucune action sur IndexedDB |
| `app.test.tsx` (5) | Interface (jsdom) : tableau de bord ; **navigation** entre les 5 sections et les écrans rapides ; **aucun bouton sans action** sur chaque écran ; parking des idées ; **parcours complet du mode réunion** (6 étapes, sortie/reprise sans perte, clôture enregistrée) ; gestion des membres |

Plus : `npm run typecheck` (TypeScript strict, 0 erreur) et `npm run build` + `scripts/verify-build.mjs` (chemins `/optimist-monday/`, manifest, icônes, pré-cache exhaustif, absence de jeton).

## 2. Tests dans un navigateur réel (Chromium headless, viewport 390×844, tactile, fuseau Europe/Paris)
Sur le build de production servi localement sous `/optimist-monday/` :
- Service Worker installé et contrôlant la page ✔
- Mélange animé des rôles, mode réunion, Mood Meter, chronomètre, Question surprise ✔ (captures vérifiées, thèmes sombre et clair)
- **Passage hors ligne** : rechargement complet de l'app, badge « Mode hors ligne », ajout d'une idée hors ligne, rechargement hors ligne → idée conservée ✔ ; aucune erreur réseau ou console
- **Mise à jour** : publication d'un nouveau `sw.js` → version détectée ; bandeau **masqué pendant la réunion en cours** ; « Mettre à jour » depuis Paramètres → rechargement, **données conservées** ✔

Défaut trouvé et corrigé pendant ces tests : deux modules d'animation chargés à la demande n'étaient pas servis hors ligne (en-tête `Vary`) → `ignoreVary` ajouté.

## 3. Non testé — à valider par vous
- **Aucun test sur un iPhone réel ni sur Safari iOS** : installation sur l'écran d'accueil, écran de lancement, zones de sécurité, Shake to Shuffle (capteurs + autorisation iOS), feuille de partage « Enregistrer dans Fichiers ».
- **Déploiement GitHub Pages non effectué** : je n'ai pas d'accès à votre compte GitHub ; le workflow n'a pas encore tourné sur GitHub. `npm ci` avec le lockfile a été validé via un miroir npm (mêmes versions et empreintes).
- Retour haptique : l'API de vibration n'existe pas sur Safari iOS → sans effet sur iPhone.

## 4. Recette conseillée sur iPhone (10 min)
1. Installer (guide) → l'icône et l'écran de lancement s'affichent, pas de barre d'adresse.
2. Paramètres → activer Shake to Shuffle → autoriser → secouer sur Rôles.
3. Démarrer une réunion test → parcourir les 6 étapes → clôturer.
4. Mode Avion → relancer l'app → tout fonctionne, badge hors ligne.
5. SAUVEGARDER MES DONNÉES → Enregistrer dans Fichiers / iCloud Drive → RESTAURER ce fichier.
