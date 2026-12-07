# iMotsCroises — PWA (front-end)

Application personnelle de mots croisés pour l'iPhone, l'iPad et le Mac : joue les grilles de la page « Jeux » de
*24 heures*, lues et publiées par le Mac. Nom affiché : « Mots croisés ». Développeur unique : Michel.

Repos liés : lecture du PDF et publication dans `../Backend` (paquet Swift `Crossword/`, script `processCrossWords`),
proxy Flask dans `../hometools-proxy`, PWA sœurs `../HomeTools` et `../iHomeTools` (même socle). Chacun a son propre CLAUDE.md.

**Contrat de référence : `docs/CONTRAT.md`** (architecture, périmètre, feuille de route, décisions).
**Contrat d'échange avec le Mac : `../Backend/docs/crosswords-contract.md`** (fichiers publiés, progression).
Toute évolution s'y reporte.

## Stack (prévue, étape 11)

- Vue 3 + TypeScript + Vite, comme iHomeTools ; web app de l'écran d'accueil (manifest + balises meta), pas de service worker.
- Déployée sur GitHub Pages ; **le repo devient public** : aucun secret, aucune grille ni donnée réelle dans le code ou
  les exemples. `VITE_PROXY_URL` dans `.env.local` (ignoré) ; la clé du proxy est saisie une fois par appareil et rangée
  chiffrée.
- Accès aux données uniquement par le proxy (`/api/whoami`, `/api/s3/read`, `/api/s3/write`), environnement `hometools`.

## Versions

- Version = tag git `vX.Y.Z`, posé par myTooling (« Commit + Tag »). Ne pas commiter : Michel passe par myTooling.

## Règles de travail

- Fichiers complets et propres, prêts pour la production : aucun reliquat de POC ni code de test.
- Travail par petites étapes : une modification, build, test par Michel, puis on continue.
- Michel décide de l'architecture : proposer les options et attendre son accord avant tout changement structurel.
- Aucune dépendance externe sans l'accord de Michel.
- Code et commentaires en anglais ; interface, documentation et échanges avec Michel en français.
