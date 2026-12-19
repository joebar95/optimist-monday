# OptiMIST Monday — *Make Mondays Matter.*

![Aperçu](docs/apercu.png)

Application web progressive (PWA) pour préparer et animer la réunion d'équipe du lundi (09h30, Europe/Paris), installable sur iPhone depuis Safari, utilisable hors ligne, **sans serveur, sans compte, sans abonnement**.

**Adresse cible :** https://joebar95.github.io/optimist-monday/

## Fonctionnalités
| Écran | Contenu |
|---|---|
| Accueil | Prochain lundi, compte à rebours, citation, icebreaker, 4 rôles, accès rapides, **DÉMARRER LA RÉUNION** |
| Réunion | Présences / absences, rôles (rotation intelligente, mélange animé, Shake to Shuffle, modification manuelle, validation), check-list |
| Mode réunion | Plein écran : Citation → Mood Meter → Icebreaker → Rôles → Réunion → Clôture ; temps écoulé, heure, idées et questions surprises à un geste |
| Idées | Parking des idées : ajout éclair, recherche, filtres, statuts, historique des statuts |
| Historique | Réunions passées + statistiques (rôles, citations, icebreakers, évolution du Mood Meter), sans classement de personnes |
| Paramètres | Équipe, thème clair/sombre, Shake to Shuffle, heure, favoris, **SAUVEGARDER MES DONNÉES**, **RESTAURER UNE SAUVEGARDE**, mise à jour |

Bibliothèques intégrées : **104 citations**, **52 icebreakers**, **88 questions surprises**.

## Démarrage rapide (développeur)
```bash
npm ci            # installation exacte (lockfile)
npm run dev       # http://localhost:5173/optimist-monday/
npm test          # 45 tests automatisés
npm run typecheck # vérification TypeScript
npm run build     # construction + vérification du build (dist/)
npm run preview   # sert dist/ localement
```

## Structure
```
src/
  components/  Composants UI (cartes de rôles, panneaux, feuilles, icônes…)
  pages/       Écrans (Accueil, Réunion, Mode réunion, Idées, Historique, Paramètres…)
  services/    Logique métier (rotation, anti-répétition, Mood, IndexedDB, sauvegarde, SW)
  hooks/       Store applicatif, routage, secousse, minuteur, thème…
  models/      Types et schéma de données
  data/        Bibliothèques de contenus et membres par défaut
  utils/       Dates Europe/Paris, aléatoire déterministe, partage/fichiers
  styles/      Tailwind + styles globaux
sw/            Gabarit du Service Worker (dist/sw.js est généré)
public/        Manifest, icônes, écrans de lancement iOS, 404.html
scripts/       Vérification du build, génération des icônes
tests/         Tests Vitest (logique, stockage, hors ligne, interface)
docs/          Documentation et guides
.github/workflows/deploy.yml  Tests + typage + build + déploiement GitHub Pages
```

## Documentation
- [Guide de publication GitHub Pages](docs/GUIDE_PUBLICATION_GITHUB_PAGES.md) ← **à lire en premier**
- [Guide d'installation sur iPhone](docs/GUIDE_INSTALLATION_IPHONE.md)
- [Guide d'utilisation](docs/GUIDE_UTILISATION.md)
- [Guide de sauvegarde / restauration](docs/GUIDE_SAUVEGARDE_RESTAURATION.md)
- [Documentation technique](docs/DOCUMENTATION_TECHNIQUE.md)
- [Rapport de tests](docs/RAPPORT_TESTS.md)

## Confidentialité
Le dépôt est public mais **ne contient aucune donnée de réunion** : toutes les données saisies restent dans l'iPhone (IndexedDB) et dans les fichiers de sauvegarde que vous choisissez d'exporter. Ne déposez jamais un fichier de sauvegarde dans le dépôt (le `.gitignore` les exclut).
