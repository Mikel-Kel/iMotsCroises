import { startIndexWatch } from "@/features/crosswords/services/crosswordIndexData";

/* =========================
   Crosswords game: start-up

   Called once by main.ts, before the core guards.
========================= */

export function startCrosswords() {
  startIndexWatch();
}
