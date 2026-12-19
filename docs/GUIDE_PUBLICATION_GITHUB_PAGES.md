# Guide de publication sur GitHub Pages

Compte : **joebar95** · Dépôt : **optimist-monday** · Adresse finale : **https://joebar95.github.io/optimist-monday/**

Aucun outil à installer : tout se fait depuis le navigateur du Mac. Le dépôt est public ; il ne contient que le code (aucune donnée de réunion).

## Étape 1 — Créer le dépôt (si ce n'est pas déjà fait)
1. Connectez-vous sur https://github.com avec le compte `joebar95`.
2. En haut à droite : **+ → New repository**.
3. Repository name : `optimist-monday` (exactement, en minuscules).
4. Visibilité : **Public** (GitHub Pages gratuit l'exige).
5. Ne cochez rien d'autre (pas de README). **Create repository**.

## Étape 2 — Déposer les fichiers
1. Décompressez `optimist-monday.zip` sur le Mac : vous obtenez un dossier `optimist-monday`.
2. Dans le Finder, ouvrez ce dossier puis **affichez les fichiers masqués** : `Cmd + Maj + .` (point). Le dossier `.github` et le fichier `.gitignore` apparaissent.
3. Sur la page du dépôt GitHub : **uploading an existing file** (ou **Add file → Upload files**).
4. Sélectionnez **tout le contenu** du dossier `optimist-monday` (y compris `.github`, `.gitignore`, `src`, `public`, `package-lock.json`…) et glissez-le dans la zone de dépôt.
5. Attendez la fin du chargement, puis **Commit changes** (branche `main`).

> Vérification : à la racine du dépôt, vous devez voir `.github`, `docs`, `public`, `scripts`, `src`, `sw`, `tests`, `index.html`, `package.json`, `package-lock.json`…
> Si `.github` n'apparaît pas : **Add file → Create new file**, nommez-le `.github/workflows/deploy.yml`, collez le contenu du fichier `deploy.yml` du ZIP, puis **Commit changes**.

## Étape 3 — Activer GitHub Pages avec GitHub Actions
1. Dépôt → **Settings → Pages**.
2. **Build and deployment → Source : GitHub Actions**.
3. C'est tout : aucun secret ni jeton n'est nécessaire.

## Étape 4 — Lancer et suivre le déploiement
1. Onglet **Actions** → workflow **« Tester et déployer sur GitHub Pages »**.
2. S'il ne s'est pas lancé seul après l'activation de Pages : **Run workflow** (bouton à droite) → **Run workflow**.
3. Les étapes s'enchaînent : installation → **tests** → **typage TypeScript** → **construction + vérification** → **déploiement**. Durée : 2 à 4 minutes.
4. Coche verte = publié. L'adresse s'affiche dans le job `deploy` : https://joebar95.github.io/optimist-monday/

Si une étape échoue (croix rouge), rien n'est publié et la version précédente reste en ligne : ouvrez l'étape en rouge pour lire le message.

## Publier une nouvelle version plus tard
1. Remplacez le ou les fichiers modifiés via **Add file → Upload files** (même emplacement), puis **Commit changes**.
2. Le workflow se relance automatiquement à chaque modification de `main`.
3. Sur l'iPhone, l'application détecte la nouvelle version et propose **Mettre à jour** (jamais pendant une réunion en cours). Aucune réinstallation, données conservées.

## Ce qui ne doit jamais être publié
Secrets, jetons, identifiants, fichiers de sauvegarde `optimist-monday-sauvegarde-*.json`, documents internes. Le workflow n'utilise aucun secret ; le build vérifie l'absence de jeton GitHub dans les fichiers publiés.
