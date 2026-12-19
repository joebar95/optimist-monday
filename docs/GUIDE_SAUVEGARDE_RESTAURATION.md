# Sauvegarde et restauration des données

## Où sont mes données ?
Dans l'iPhone uniquement (base locale IndexedDB de l'app installée). Rien n'est envoyé sur Internet ni sur GitHub.

Cette base survit à la fermeture de l'app et aux mises à jour. **Ce n'est pas pour autant une sauvegarde garantie** : suppression de l'app, réinitialisation ou changement d'iPhone, nettoyage des données de sites par iOS… Exportez régulièrement (idéalement une fois par mois et avant toute manipulation de l'iPhone).

## Sauvegarder (export JSON)
1. **Paramètres → SAUVEGARDER MES DONNÉES**.
2. La feuille de partage iOS s'ouvre : choisissez **Enregistrer dans Fichiers**.
3. Choisissez **iCloud Drive** (par exemple un dossier « OptiMIST ») → **Enregistrer**.

Le fichier `optimist-monday-sauvegarde-AAAA-MM-JJ_HHhMM.json` contient : membres (y compris supprimés), réunions, rôles, citations et icebreakers utilisés, Mood Meter collectif (compteurs anonymes), questions surprises, idées, favoris et paramètres. La date de la dernière sauvegarde est affichée dans Paramètres.

## Restaurer
1. **Paramètres → RESTAURER UNE SAUVEGARDE**.
2. Sélectionnez le fichier dans Fichiers / iCloud Drive.
3. L'application **contrôle le fichier** (format, dates, doublons, version). En cas de problème : message détaillé, **aucune donnée modifiée**.
4. Un résumé s'affiche (date, nombre de membres, réunions, idées) : confirmez **Remplacer**.
5. Le remplacement est atomique : tout ou rien.

## Changer d'iPhone
Sauvegarder sur l'ancien → installer l'app sur le nouveau (guide d'installation) → restaurer.

## Compatibilité des versions
Chaque fichier porte un numéro de schéma. Une version plus récente de l'application sait migrer les anciens fichiers. Un fichier créé par une version plus récente que l'app installée est refusé : mettez l'app à jour d'abord.
