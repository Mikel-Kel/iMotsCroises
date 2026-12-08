import { startIndexWatch } from "@/features/crosswords/services/crosswordIndexData";
import { startPlayerWatch } from "@/features/crosswords/services/player";

/* =========================
   Crosswords game: start-up

   Called once by main.ts, before the core guards.
========================= */

export function startCrosswords() {
  startPlayerWatch();
  startIndexWatch();
}
