import { startIndexWatch } from "@/features/crosswords/services/crosswordIndexData";
import { startPlayerWatch } from "@/features/crosswords/services/player";
import { startSettingsWatch } from "@/features/crosswords/services/settings";
import { startSourceWatch } from "@/features/crosswords/services/sourceChoice";

/* =========================
   Crosswords game: start-up

   Called once by main.ts, before the core guards.
========================= */

export function startCrosswords() {
  startPlayerWatch();
  startSettingsWatch();
  startSourceWatch();
  startIndexWatch();
}
