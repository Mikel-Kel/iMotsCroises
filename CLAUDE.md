# iMotsCroises — PWA (front-end)

Application personnelle de mots croisés pour l'iPhone, l'iPad et le Mac : joue les grilles de la page « Jeux » de
*24 heures* et la grille du samedi de *Le Temps* (depuis le 2026-12-27), lues et publiées par le Mac. Nom affiché :
« Mots croisés ». Développeur unique : Michel.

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
  reporte de l'autre. Écarts voulus : mode clair de `theme.css` en tons papier chauds au lieu du blanc (moins éblouissant sur l'iPad, 2026-12-11), capacités de whoami non lues (aucune capacité de domaine, D4), pas de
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
- Réglages (choix de Michel du 2026-12-10) : ⚙︎ de l'en-tête, toujours visible, ouvre `core/components/SettingsSheet.vue`
  (feuille plein écran) ; `App.vue` y place une section par jeu. Réglages gardés sur l'appareil, non synchronisés.
- Stockage de l'appareil : localStorage préfixé `ht:<envId>:` (contrat multi-environnements §10), noms commençant par
  le jeu (`crosswords.index`) : sur le Mac, Safari partage ce stockage avec HomeTools et iHomeTools.
- Mots croisés (`src/features/crosswords/`) : `CrosswordsModule.vue` montre la liste (`views/PuzzleList.vue`, gardée
  montée) ou la grille ouverte (`views/PuzzleGame.vue`, `services/navigation.ts`) ; en jeu, l'en-tête d'`App.vue`
  montre la date de la grille et « ‹ Grilles ».
  - Liste : `games/crosswords/index.json` (lecteur `contracts/crosswordIndex.ts`, service
    `services/crosswordIndexData.ts`), lu à la connexion, au retour au premier plan et sur « Actualiser », copie
    gardée (`crosswords.index`). Au-dessus de la liste, les logos de *24 heures* et de *Le Temps*
    (`src/assets/logos/`, fournis par Michel, sans texte) choisissent le journal (`services/sourceChoice.ts`,
    `crosswords.source`, *24 heures* par défaut ; `source` de l'index, contrat 1.7). Dans l'ordre du Mac : date
    (« Jeudi 3 décembre », année si ce n'est pas l'année en cours, `format.ts`), numéro (« Grille 265 », *Le Temps*),
    taille, « Solution disponible », « Solution demain » (jour de parution, heure de Zurich) ou « Solution bientôt »
    (jour passé, publication de 04:00 pas encore faite) ; *Le Temps* : « Solution samedi prochain », puis « Solution
    bientôt ». Une seule ligne d'état (choix de Michel du
    2026-12-11), d'après la copie de l'appareil (`progressStatus` de `letterStore.ts`) : « Terminée sans erreur »
    (grisé), « Terminée » (remplie, pas juste ; noir), « En cours », sinon le texte de la solution ; ces deux-là en
    rouge le jour de parution, en vert si la solution est disponible. À chaque lecture de l'index, progression de
    chaque grille lue dans le magasin (`services/progressPull.ts`, en parallèle, grille ouverte exclue) et gardée sur
    l'appareil si plus récente et rien à envoyer (`keepStoreProgress`) : la liste suit les autres appareils du joueur
    (choix de Michel du 2026-12-12).
  - Grille : `games/crosswords/<id>.json` (lecteur `contracts/crossword.ts`, `services/puzzleData.ts`), copie gardée
    montrée d'abord (`crosswords.puzzle.<id>`), puis relue dans le magasin. Copies et lettres des grilles absentes de
    l'index retirées à chaque lecture de l'index.
  - Mots (`model/words.ts`) : suites d'au moins deux cases blanches ; définition de même rang dans la ligne ou la
    colonne, « (définition absente) » au-delà (coquille du journal). Repères du journal : lignes A, B, … (I, II, …
    pour *Le Temps*, `rowLabels`, plus petits dans la grille), colonnes 1, 2, …
  - Partie (`model/useCrosswordGame.ts`) : curseur et sens ; case touchée deux fois → autre sens ; lettre → case
    vide suivante du mot (depuis son début si les cases vides sont derrière), mot complet → première case vide du
    mot incomplet suivant, grille complète → le curseur reste ; saisie sur un mot déjà complet : case par case
    (choix de Michel du 2026-12-09) ; une case marquée fausse par « Vérifier » compte comme vide pour la saisie et
    les sauts (choix de Michel du 2026-12-13) ; ⌫ efface puis recule ; ‹ › et Tab mot précédent ou suivant ; flèches (d'abord changement de
    sens). Grille remplie : SHA-256 des lignes comparé à `solutionHash`, « Bravo, la grille est juste ! » ou
    « Grille remplie, mais pas encore juste. » (aucune lecture de la solution) ; grille juste → `completedAt`.
    Sans `solutionHash` (*Le Temps*, solution la semaine suivante, contrat §4.8) : « Grille remplie. », ni juste ni
    fausse, `completedAt` vide ; la solution publiée, le contrôle se fait à l'ouverture.
  - Progression (choix de Michel du 2026-12-09) : gardée sur l'appareil à chaque saisie (`services/letterStore.ts`,
    `crosswords.letters.<joueur>.<id>`, forme du fichier de progression plus `pending`), écrite dans le magasin
    (`services/progressSync.ts`, `games/progress/<joueur>/crosswords/<id>.json`, lecteur `contracts/progress.ts`)
    au plus toutes les 3 s, au passage en arrière-plan et à la fermeture de la grille ; hors ligne, envoi une fois
    connecté. Relue à l'ouverture, au retour au premier plan et à la connexion : la copie la plus récente
    (`updatedAt`) gagne. Joueur de `services/player.ts` (`crosswords.player` pour le hors ligne).
  - Vérifier / révéler (`components/HelpMenu.vue`, ampoule 💡 de la barre de la définition ou du haut du panneau des
    définitions, petit menu déroulant ; choix de Michel du 2026-12-10) : vérifier la case, le mot ou la grille,
    révéler la case ou le mot (ni grille entière ni page du journal), seulement si `solutionAvailable` de l'index
    (lendemain). Le jour même, avec le réglage « Vérifier le jour même » (choix de Michel du 2026-12-11) : vérifier le
    mot ou la grille par `wordHashes` (contrat 1.5, `checkWords`, `model/gridHash.ts`) ; un mot complet faux est
    marqué sur ses cases, sauf celles d'un mot croisé juste. Solution
    lue à la première action (`contracts/crosswordSolution.ts`, `services/solutionData.ts`), gardée sur l'appareil
    (`crosswords.solution.<id>`, contrôlée par `solutionHash`, retirée avec la grille). Vérifier : lettres fausses
    selon les réglages (par défaut fond rouge clair) jusqu'à leur changement (non gardées). Révéler : lettres écrites, cases marquées d'un coin et
    verrouillées, gardées et synchronisées (`revealed` du fichier de progression) ; grille juste avec des cases
    révélées : « Grille complète, avec N cases révélées. ». Empreinte : `model/gridHash.ts`.
  - Réglages (`components/CrosswordsSettings.vue`, `services/settings.ts`, `crosswords.settings`, choix de Michel du
    2026-12-11), appliqués tout de suite à la grille ouverte, avec un aperçu : « Jouer avec le mot mystère » (oui par
    défaut : cases du mot remplies au fil de la grille, `components/MysteryWord.vue`, en ligne sous la grille en étroit,
    en colonne à côté en large, choix de Michel du 2026-12-15 ; non : ni cases grisées ni numéros 1…N ni cases du mot) ; lettres de la grille : police de l'appareil (Système, Arrondie,
    Journal, Machine à écrire, Manuscrite), taille (Petite 50 % de la case et cases réduites à 85 %, Moyenne 60 %,
    Grande 70 %), épaisseur (Fine, Normale, Appuyée, Grasse) ; cases en erreur : style (Lettre, Fond, Barrée) et couleur (Rouge,
    Orange, Violet, `--grid-wrong-<couleur>` de `theme.css`) ; « Vérifier le jour même » (non par défaut).
  - Écran (`components/PuzzleBoard.vue`, choix de Michel du 2026-12-08) : large (≥ 900 px) grille et toutes les
    définitions à droite (`ClueList.vue`) ; étroit, barre de la définition courante (toucher → toutes les
    définitions), ‹ ›, loupe quand les cases font moins de 30 px (cases de 34 px, la grille suit le curseur). Écran
    tactile : clavier de l'app QWERTZ, A–Z, ⇄ et ⌫ (`LetterKeyboard.vue`), en large ‹ › de chaque côté d'un clavier plus bas (touches de 34 px, au profit de la grille) ; clavier physique partout. Couleurs de la
    grille : `--grid-*` de `theme.css`. Taille de la grille indépendante des textes : barre de la définition de
    hauteur fixe (deux lignes, puis « … »), messages flottant au-dessus de la grille (un toucher les masque).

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
