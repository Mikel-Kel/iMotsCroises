# Mots croisés — Contrat de référence

Toute évolution de comportement, de format ou de déploiement s'y reporte.

## 1. But

Jouer sur l'iPhone, l'iPad et le Mac le mot croisé de la page « Jeux » du quotidien *24 heures*, à partir du PDF de la
page enregistré depuis l'app e-Paper, et depuis le 2026-12-27 la grille du samedi de *Le Temps*, à partir de la double
page imprimée en PDF depuis PressReader. Usage strictement personnel (abonné), aucune redistribution.

## 2. Architecture

| Partie | Où | Rôle |
|---|---|---|
| Lecture du PDF | `../Backend/Crossword` (paquet Swift, privé) | grille, définitions, solution, contrôles ; format de la page dans `Crossword/docs/source-format.md` |
| Traitement et publication | `../Backend` (`watchDownloads`, `processGames`, agent `releaseGames` à 04:00) | reconnaît le PDF déposé, le fait lire, publie dans le magasin `data` |
| Échange | `../Backend/docs/games-contract.md` | fichiers publiés (`games/`), conservation, progression des joueurs |
| Frontend | ce repo, `iMotsCroises` (PWA, public) | liste des grilles, jeu, progression |

- Environnement `hometools` du proxy (`../hometools-proxy`), accès par Tailscale et clé du proxy, comme HomeTools et
  iHomeTools ; aucune capacité de domaine, aucune nouvelle route.
- Une seule PWA pour l'iPhone, l'iPad et le Mac, déployée sur GitHub Pages (repo public : aucune grille, aucun secret
  dans le code).

## 3. Périmètre de la phase 1

- Dépôt du PDF en un geste dans le dossier surveillé (*Partager → Enregistrer dans Fichiers*), traitement automatique.
- Liste des grilles publiées, sans doublon (même identifiant raetsel = même grille).
- Jeu : grille, définition du mot choisi, clavier ; clavier physique sur iPad et Mac.
- Plusieurs joueurs de la famille, chacun avec sa progression, enregistrée dans le magasin par joueur (`owner` de
  l'appareil) : reprise d'un appareil à l'autre.
- Vérifier et révéler ; solution dans un fichier à part, lue seulement à une action du joueur.
- Solution jamais accessible le jour de la parution, seulement à partir du lendemain (page PDF comprise) ;
  le jour même, seul le contrôle « grille juste » par empreinte.
- Les 30 dernières grilles (réglable), les plus anciennes retirées par le Mac.
- PDF original publié à partir du lendemain (`games/pages/`), plus montré par l'app (2026-12-10).

Phase 2 (2026-12-09) : récupération automatique de l'édition complète sur l'e-Paper web (epaper.24heures.ch), chaque
nuit à 04:00 (02:00 jusqu'au 2026-12-14) sauf le dimanche, édition du jour seulement (une édition manquée se dépose à la main) ; la page des
mots croisés en est extraite par `mots-publish`.

Hors périmètre : autres jeux de la page (sudoku…), pour lesquels l'arborescence `games/` du contrat d'échange est déjà
prévue.

## 4. Contrôles de cohérence

Faits au Mac à la lecture du PDF (contrat d'échange §3) :
1. Les cases noires de la grille et celles de la solution coïncident exactement (sinon refus).
2. Le mot mystère reconstitué à partir des cases grises 1…N est imprimé sur la page, accents et casse ignorés
   (sinon refus).
3. Une définition par mot d'au moins deux cases (avertissement, la grille est publiée).

## 5. Feuille de route

| Étape | Contenu | Repo | État |
|---|---|---|---|
| 1–7 | Analyse du PDF, extraction complète et contrôles, validés sur trois exemples (d'abord pour une app iOS native) | Backend/Crossword | Fait |
| 8 | Passage en PWA : paquet déplacé dans le Backend, app iOS retirée, contrat d'échange 1.0 | les deux | Fait |
| 9 | Outil `mots-publish` (fichiers du contrat, envoi, règle du lendemain, conservation) et tests | Backend/Crossword | Fait |
| 10 | `watchDownloads` : motif « 24 heures » ; `processGames` ; agent `releaseGames` (04:00) | Backend | Fait |
| 11 | Squelette d'`iMotsCroises` (base d'iHomeTools) et liste des grilles | iMotsCroises | Fait |
| 12 | Écran de jeu : grille, définition, clavier, contrôle « grille juste » | iMotsCroises | Fait |
| 13a | Progression dans le magasin, synchronisée entre les appareils d'un joueur ; états de la liste suivant les autres appareils (relus à chaque lecture de l'index, 2026-12-12) | iMotsCroises | Fait |
| 13b | Vérifier (case, mot, grille) et révéler (case, mot), à partir du lendemain ; menu de l'ampoule 💡 | iMotsCroises | Fait |
| 13c | Page PDF (à partir du lendemain) ; accès retiré de l'app le 2026-12-10 | iMotsCroises | Fait |
| 14 | Dépôt de l'édition complète : `mots-publish` y trouve et extrait la page des mots croisés | Backend/Crossword | Fait |
| 15 | Script Chrome de l'e-Paper (`fetchEpaper`, téléchargement de l'édition du jour), lancé à 04:00 par `releaseGames`, nouvelles tentatives jusqu'à 06:00 si le site ne confirme pas la session | Backend | Fait |
| 16 | *Le Temps* : lecture de la double page PressReader (`LeTempsPage`), contrat d'échange 1.7, publication par `mots-publish` (grille sans solution, solution avec la grille suivante) | Backend/Crossword | Fait |
| 17 | *Le Temps* dans l'app : choix du journal par les logos, chiffres romains, grille sans solution ; puis motif PressReader dans `downloadWatcher.gamePatterns` | iMotsCroises, Backend | En cours |
| 18 | Téléchargement automatique depuis PressReader | Backend | À faire |

## 6. Décisions

| ID | Question | Décision | État |
|---|---|---|---|
| D1 | Natif ou PWA ? | PWA + traitement sur le Mac, comme HomeTools (2026-12-07) ; l'app native signée avec l'Apple ID gratuit est abandonnée | **Décidé** |
| D2 | Où vit la lecture du PDF ? | Paquet Swift dans `Backend/Crossword` | **Décidé** |
| D3 | Dépôt du PDF ? | Dossier surveillé par `watchDownloads`, reconnu par son nom | **Décidé** |
| D4 | Environnement, magasin ? | `hometools`, magasin `data`, préfixe `games/` (un dossier par jeu, page stockée une fois) ; pas de capacité de domaine | **Décidé** |
| D5 | Progression ? | Dans le magasin, par joueur (`owner`) ; plusieurs joueurs de la famille | **Décidé** |
| D6 | Repo du frontend ? | Ce repo, renommé `iMotsCroises`, public | **Décidé** |
| D7 | Extraction du texte ? | Décodage du flux de contenu PDF (`CGPDFScanner`), pas PDFKit | **Décidé** |
| D8 | Cases noires et grises ? | Rendu en niveaux de gris de la grille, échantillonnage des cases | **Décidé** |
| D9 | Mot mystère ? | Reconstitué depuis les cases grises ; le texte imprimé sert à valider | **Décidé** |
| D10 | Masquer l'encadré Solutions dans la visionneuse PDF ? | Non : la page n'est publiée qu'avec la solution, à partir du lendemain (D13) | **Décidé** |
| D11 | Où est la solution ? | Fichier séparé `<id>-solution.json`, lu à la demande (plusieurs joueurs) | **Décidé** |
| D12 | Combien de grilles garder ? | Les 30 dernières par jeu (`games.keep` d'`AppParameters.json`), purge par le Mac, progression comprise | **Décidé** |
| D13 | Quand la solution est-elle accessible ? | À partir du lendemain de la parution (heure de Zurich) : solution et page retenues sur le Mac jusque-là ; le jour même, contrôle de fin par `solutionHash` | **Décidé** |
| D14 | Récupération automatique ? | Chrome piloté par AppleScript (comme Card24) clique « Télécharger l'édition complète en PDF » ; l'édition passe par le dossier surveillé, `mots-publish` en extrait la page (2026-12-09) | **Décidé** |
| D15 | Quand ? | À 04:00 (agent `releaseGames`, 02:00 jusqu'au 2026-12-14), nouvelles tentatives jusqu'à 06:00 si la session n'est pas confirmée, sauf le dimanche, édition du jour seulement ; une édition manquée se dépose à la main (2026-12-10) | **Décidé** |
| D16 | Session e-Paper perdue (code par e-mail) ? | Signaler (`ERR` dans le journal Housekeeping), ne rien tenter ; reconnexion à la main. L'onglet e-Paper reste ouvert et connecté dans Chrome, jamais fermé (la fermeture perd la session) (2026-12-10) | **Décidé** |
| D17 | Réglages ? | ⚙︎ dans l'en-tête, toujours visible, une section par jeu ; gardés sur l'appareil (non synchronisés). Réglages : jouer avec le mot mystère (oui par défaut ; non : ni cases grisées ni numéros) (2026-12-10) ; police, taille (une petite police réduit les cases) et épaisseur des lettres, style et couleur des cases en erreur, vérifier le mot ou la grille le jour même par empreintes de mots (contrat d'échange 1.5) (2026-12-11) | **Décidé** |

| D18 | *Le Temps* ? | Même jeu `crosswords`, deuxième source (`source`, identifiant `T` + `AAMMJJ`), lignes en chiffres romains ; la grille est jouée sans solution une semaine, la solution vient avec la grille suivante ; la double page n'est jamais publiée ; dans l'app, les logos des deux journaux au-dessus de la liste choisissent le journal (2026-12-27) | **Décidé** |

## 7. Risques

| ID | Risque | Parade |
|---|---|---|
| R1 | Changement de mise en page du journal | Ancrage sur des repères textuels, contrôles §4, `mots-inspect` sur le nouvel exemple |
| R2 | L'app e-Paper ne permet pas d'enregistrer le PDF dans Fichiers | À vérifier sur l'iPhone et l'iPad |
| R3 | Mac éteint : pas de traitement | Le PDF attend dans le dossier surveillé ; traité au passage suivant |
