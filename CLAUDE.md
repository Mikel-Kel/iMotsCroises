# Mots croisés — app iOS (iPhone et iPad)

Application personnelle de mots croisés, native, pour iPhone et iPad. Nom affiché : « Mots croisés ».
Développeur unique : Michel. Développée sur le Mac `airmike` (MacBook Air M1, macOS 27, Xcode 27).

Repos liés : app myTooling dans `../myTooling` (releases des repos). Repo GitHub privé `Mikel-Kel/MotsCroises`.

## Stack

- SwiftUI, Swift, projet Xcode `MotsCroises.xcodeproj` (format de projet d'Xcode 27, `project.xcproj` en JSON ;
  dossiers synchronisés : un fichier ajouté dans `MotsCroises/` fait partie de la cible sans modifier le projet).
- Cibles : `MotsCroises` (app), `MotsCroisesTests` (Swift Testing), `MotsCroisesUITests`. Schéma partagé : `MotsCroises`.
- Bundle : `local.Michel.MotsCroises`. iPhone et iPad (`TARGETED_DEVICE_FAMILY` `1,2`), iOS 27.2 au minimum.
- Aucun package externe sans l'accord de Michel.

## Build

- Vérification en ligne de commande, dans un dossier temporaire et sans signature :
  `xcodebuild build -project MotsCroises.xcodeproj -scheme MotsCroises -destination "generic/platform=iOS Simulator"`
  `-derivedDataPath <dossier temporaire> CODE_SIGNING_ALLOWED=NO`.
- Installation sur l'iPhone et l'iPad : depuis Xcode (⌘R sur l'appareil), pas de livraison par myTooling.
- Après chaque modification du code : vérifier que le build passe avant de rendre la main.

## Versions

- Version = tag git `vX.Y.Z`, posé par myTooling (« Commit + Tag »). Ne pas commiter : Michel passe par myTooling.

## Règles de travail

- Fichiers complets et propres, prêts pour la production : aucun reliquat de POC ni code de test.
- Travail par petites étapes : une modification, compilation, test par Michel, puis on continue.
- Michel décide de l'architecture : proposer les options et attendre son accord avant tout changement structurel.
- Code et commentaires en anglais ; échanges avec Michel en français.
