import { ref } from "vue";

import { environmentEstablished } from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import { log } from "@/core/utils/logger";

import type { CrosswordIndex } from "@/features/crosswords/contracts/crosswordIndex";

import { progressFile } from "@/features/crosswords/contracts/progress";

import { keepStoreProgress } from "./letterStore";
import { openedPuzzleId } from "./navigation";
import { player } from "./player";

/* =========================
   Progress of the other devices of the player

   On each read of the index (crosswordIndexData.ts), the
   progress of every listed puzzle is read in the store, in
   parallel, and kept on the device when more recent
   (keepStoreProgress): the list then shows the state reached
   on the iPhone, the iPad or the Mac of the same owner, also
   offline afterwards. The open puzzle is left to its own sync
   (progressSync.ts). A missing file: puzzle not started.
========================= */

/* Bumped when a copy was kept: the list reads its states again. */
export const progressPulled =
  ref(0);

let running = false;

export async function pullProgress(
  index: CrosswordIndex
) {
  const current =
    player.value;

  if (running || !current || !environmentEstablished()) {
    return;
  }

  running = true;

  try {
    const kept =
      await Promise.all(
        index.puzzles
          .filter(entry => entry.id !== openedPuzzleId.value)
          .map(async entry => {
            try {
              const raw =
                await readDataJson(progressFile(current, entry.id));

              return raw !== null && entry.id !== openedPuzzleId.value
                ? keepStoreProgress(current, entry, raw)
                : false;

            } catch (err) {
              log.warn(`[Crosswords] progress of ${entry.id} not read`, err);
              return false;
            }
          })
      );

    if (kept.some(Boolean)) {
      progressPulled.value += 1;
    }

  } finally {
    running = false;
  }
}
