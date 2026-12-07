# Mots croisés — Contrat de référence

Toute évolution de comportement, de format ou de déploiement s'y reporte.

## 1. But

Jouer sur l'iPhone, l'iPad et le Mac le mot croisé de la page « Jeux » du quotidien *24 heures*, à partir du PDF de la
page enregistré depuis l'app e-Paper. Usage strictement personnel (abonné), aucune redistribution.

## 2. Architecture

| Partie | Où | Rôle |
|---|---|---|
| Lecture du PDF | `../Backend/Crossword` (paquet Swift, privé) | grille, définitions, solution, contrôles ; format de la page dans `Crossword/docs/source-format.md` |
| Traitement et publication | `../Backend` (`watchDownloads`, `processCrossWords`) | reconnaît le PDF déposé, le fait lire, publie dans le magasin `data` |
| Échange | `../Backend/docs/crosswords-contract.md` | fichiers publiés, progression des joueurs |
| Frontend | ce repo, `iMotsCroises` (PWA, public) | liste des grilles, jeu, progression |

- Environnement `hometools` du proxy (`../hometools-proxy`), accès par Tailscale et clé du proxy, comme HomeTools et
  iHomeTools ; aucune capacité de domaine, aucune nouvelle route.
- Une seule PWA pour l'iPhone, l'iPad et le Mac, déployée sur GitHub Pages (repo public : aucune grille, aucun secret
  dans le code).

## 3. Périmètre de la phase 1

- Dépôt du PDF en un geste dans le dossier surveillé (*Partager → Enregistrer dans Fichiers*), traitement automatique.
- Liste des grilles publiées, sans doublon (même identifiant raetsel = même grille).
- Jeu : grille, définition du mot choisi, clavier ; clavier physique sur iPad et Mac.
- Progression enregistrée dans le magasin, par joueur (`owner` de l'appareil) : reprise d'un appareil à l'autre.
- Vérifier et révéler ; solution jamais visible sans action du joueur.
- PDF original consultable.

Hors périmètre : récupération automatique de la page depuis l'e-Paper, autres jeux de la page.

## 4. Contrôles de cohérence

Faits au Mac à la lecture du PDF (contrat d'échange §3) :
1. Les cases noires de la grille et celles de la solution coïncident exactement (sinon refus).
2. Le mot mystère reconstitué à partir des cases grises 1…N est imprimé sur la page (sinon refus).
3. Une définition par mot d'au moins deux cases (avertissement, la grille est publiée).

## 5. Feuille de route

| Étape | Contenu | Repo | État |
|---|---|---|---|
| 1–7 | Analyse du PDF, extraction complète et contrôles, validés sur trois exemples (d'abord pour une app iOS native) | Backend/Crossword | Fait |
| 8 | Passage en PWA : paquet déplacé dans le Backend, app iOS retirée, brouillon du contrat d'échange | les deux | En cours |
| 9 | Outil `mots-publish` (fichiers du contrat, index, dédoublonnage) et tests | Backend/Crossword | À faire |
| 10 | `watchDownloads` : motif « 24 heures » ; `processCrossWords` | Backend | À faire |
| 11 | Squelette d'`iMotsCroises` (base d'iHomeTools) et liste des grilles | iMotsCroises | À faire |
| 12 | Écran de jeu : grille, définition, clavier | iMotsCroises | À faire |
| 13 | Progression dans le magasin, vérifier / révéler, PDF | iMotsCroises | À faire |

## 6. Décisions

| ID | Question | Décision | État |
|---|---|---|---|
| D1 | Natif ou PWA ? | PWA + traitement sur le Mac, comme HomeTools (2026-12-07) ; l'app native signée avec l'Apple ID gratuit est abandonnée | **Décidé** |
| D2 | Où vit la lecture du PDF ? | Paquet Swift dans `Backend/Crossword` | **Décidé** |
| D3 | Dépôt du PDF ? | Dossier surveillé par `watchDownloads`, reconnu par son nom | **Décidé** |
| D4 | Environnement, magasin ? | `hometools`, magasin `data`, préfixe `crosswords/` ; pas de capacité de domaine | **Décidé** |
| D5 | Progression ? | Dans le magasin, par joueur (`owner`) | **Décidé** |
| D6 | Repo du frontend ? | Ce repo, renommé `iMotsCroises`, public | **Décidé** |
| D7 | Extraction du texte ? | Décodage du flux de contenu PDF (`CGPDFScanner`), pas PDFKit | **Décidé** |
| D8 | Cases noires et grises ? | Rendu en niveaux de gris de la grille, échantillonnage des cases | **Décidé** |
| D9 | Mot mystère ? | Reconstitué depuis les cases grises ; le texte imprimé sert à valider | **Décidé** |
| D10 | Masquer l'encadré Solutions dans la visionneuse PDF ? | — | Ouvert |

## 7. Risques

| ID | Risque | Parade |
|---|---|---|
| R1 | Changement de mise en page du journal | Ancrage sur des repères textuels, contrôles §4, `mots-inspect` sur le nouvel exemple |
| R2 | L'app e-Paper ne permet pas d'enregistrer le PDF dans Fichiers | À vérifier sur l'iPhone et l'iPad |
| R3 | Mac éteint : pas de traitement | Le PDF attend dans le dossier surveillé ; traité au passage suivant |
