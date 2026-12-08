# iMotsCroises — PWA (front-end)

Application personnelle de mots croisés pour l'iPhone, l'iPad et le Mac : joue les grilles de la page « Jeux » de
*24 heures*, lues et publiées par le Mac. Nom affiché : « Mots croisés ». Développeur unique : Michel.

Repos liés : lecture du PDF et publication dans `../Backend` (paquet Swift `Crossword/`, script `processGames`),
proxy Flask dans `../hometools-proxy`, PWA sœurs `../HomeTools` et `../iHomeTools` (même socle). Chacun a son propre CLAUDE.md.

**Contrat de référence : `docs/CONTRAT.md`** (architecture, périmètre, feuille de route, décisions).
**Contrat d'échange avec le Mac : `../Backend/docs/games-contract.md`** (fichiers publiés, progression).
Toute évolution s'y reporte.

## Stack

- Vue 3 + TypeScript + Vite, sans routeur, mêmes dépendances et versions qu'iHomeTools (accord de Michel, 2026-12-08).
  Alias `@/` → `src/`, base `/iMotsCroises/` en production. Web app de l'écran d'accueil (manifest + balises meta),
  pas de service worker. Icône : `public/icons/` (192 et 512 px), `src/assets/icons/app.png` (en-tête).
- Déployée sur GitHub Pages : `https://mikel-kel.github.io/iMotsCroises/`, même origine que HomeTools et iHomeTools
  (déjà acceptée par le proxy en CORS). **Le repo est public** : aucun secret, aucune grille ni donnée réelle dans le
  code ou les exemples.
  - `.env.local` (ignoré) : `VITE_PROXY_URL`. Toute variable `VITE_*` finit en clair dans le bundle public.
  - La clé du proxy n'est jamais dans le build : saisie une fois par appareil, rangée chiffrée (`proxyKeyVault.ts`,
    coffre propre à l'app `imotscroises-vault`).
- Commandes : `npm run dev` (http://localhost:5173), `npm run build` (`vue-tsc -b && vite build`). Pas de tests ni de lint.
  `noUnusedLocals` / `noUnusedParameters` : tout code inutilisé fait échouer le build. Après chaque modification du
  code : vérifier que le build passe avant de rendre la main.

## Architecture

- `src/core/` : proxy, environnement, version, maintenance, stockage ; un dossier par jeu dans `src/features/`
  (`crosswords/` ; le sudoku viendrait à côté, avec un écran d'accueil à partir du deuxième jeu). Le cœur n'importe
  jamais un jeu.
- Pièces reprises d'iHomeTools (`proxyClient`, `proxyKeyVault`, `environmentGuard`, `environmentState`,
  `browserStorage`, `dataStore`, `versionGuard`, `appStatusGuard`, contrats `environment`, `read`, `appStatus`,
  `AppUnavailable.vue`, `theme.css`) : même comportement, commentaires traduits ; une correction faite d'un côté se
  reporte de l'autre. Écarts voulus : capacités de whoami non lues (aucune capacité de domaine, D4), pas de
  `holdReloadWhile` ni d'`onAppParameters` tant qu'aucun jeu n'en a besoin.
- Réseau : uniquement le proxy, via Tailscale (`proxyFetch`, seul module qui lit `VITE_PROXY_URL` et envoie
  `X-Proxy-Key`). Chaque appareil d'un joueur doit être déclaré dans `identities` d'`environments.json` du proxy.
  Démarrage par `GET /api/whoami`, relance toutes les minutes et au retour au premier plan ; écran bloquant
  `AppUnavailable.vue` (refus, clé absente ou refusée, contrat incompatible). Hors ligne avec une clé rangée : l'app
  s'ouvre avec la dernière liste gardée, bandeau d'état.
- Joueur : `owner` de whoami (`deviceOwner`, gardé sous `ht:<envId>:owner`), à défaut le `device`
  (contrat d'échange §5).
- Version : `__APP_VERSION__` (package.json) comparée à `iMotsCroisesVersion` de `settings/AppParameters.json`
  (écrite par myTooling à chaque Deliver) ; mêmes fréquences qu'iHomeTools. Bandeau « Recharger » / « Plus tard ».
- Maintenance : `settings/appStatus.json`, bandeau sans blocage.
- Stockage de l'appareil : localStorage préfixé `ht:<envId>:` (contrat multi-environnements §10), noms commençant par
  le jeu (`crosswords.index`) : sur le Mac, Safari partage ce stockage avec HomeTools et iHomeTools.
- Mots croisés (`src/features/crosswords/`) : `games/crosswords/index.json` (lecteur `contracts/crosswordIndex.ts`,
  service `services/crosswordIndexData.ts`), lu à la connexion, au retour au premier plan et sur « Actualiser », copie
  gardée. `CrosswordsModule.vue` : liste dans l'ordre du Mac, date (« Jeudi 3 décembre », année si ce n'est pas
  l'année en cours), taille, « Solution disponible », « Solution demain » (jour de parution, heure de Zurich) ou
  « Solution bientôt » (jour passé, publication de 02:00 pas encore faite).

## Versions

- Version = `version` de package.json et tag git `vX.Y.Z`, posés par myTooling (« Commit + Tag », « Deliver
  afterwards » pour livrer). Ne pas commiter : Michel passe par myTooling.

## Règles de travail

- Fichiers complets et propres, prêts pour la production : aucun reliquat de POC ni code de test.
- Travail par petites étapes : une modification, build, test par Michel, puis on continue.
- Michel décide de l'architecture : proposer les options et attendre son accord avant tout changement structurel.
- Aucune dépendance externe sans l'accord de Michel.
- Code et commentaires en anglais ; interface, documentation et échanges avec Michel en français.
- Ne jamais lire ni afficher de fichier `.env*` ou contenant des secrets.
