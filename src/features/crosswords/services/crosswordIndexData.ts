import {
  ref,
  shallowRef,
  watch,
} from "vue";

import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import {
  environment,
  environmentEstablished,
  storedEnvId,
} from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import { log } from "@/core/utils/logger";

import {
  CROSSWORD_INDEX_FILE,
  readCrosswordIndex,
  type CrosswordIndex,
} from "@/features/crosswords/contracts/crosswordIndex";

import { pullProgress } from "./progressPull";
import { prunePuzzles } from "./puzzleData";

/* =========================
   List of the published crosswords

   games/crosswords/index.json, read at connection, when the
   app comes back to the foreground and on « Actualiser ».
   Copy kept on the device (ht:<envId>:crosswords.index, about
   2 KB for 30 puzzles): the list opens offline with the last
   one received. The list shown stays in place during a
   reload and after a failure. Each index read removes the
   copies of the puzzles it no longer lists (puzzleData.ts)
   and reads the progress of the others (progressPull.ts).
========================= */

const INDEX_CACHE = "crosswords.index";

export const crosswordIndex =
  shallowRef<CrosswordIndex | null>(null);

export const indexLoading =
  ref(false);

/* index.json missing: nothing published by the Mac yet. */
export const indexMissing =
  ref(false);

export const indexError =
  ref("");

let running = false;

async function loadIndex() {
  if (running || !environmentEstablished()) {
    return;
  }

  running = true;
  indexLoading.value = true;

  try {
    const raw =
      await readDataJson(CROSSWORD_INDEX_FILE);

    indexMissing.value =
      raw === null;

    if (raw !== null) {
      const index =
        readCrosswordIndex(raw);

      crosswordIndex.value = index;
      writeStored(INDEX_CACHE, raw);
      prunePuzzles(index);
      void pullProgress(index);
    }

    indexError.value = "";

  } catch (err) {
    log.warn("[Crosswords] index not read", err);

    indexError.value =
      err instanceof Error
        ? err.message
        : String(err);

  } finally {
    running = false;
    indexLoading.value = false;
  }
}

export function refreshIndex() {
  return loadIndex();
}

/* Set once at start-up (crosswords.ts). */
export function startIndexWatch() {
  watch(
    storedEnvId,

    env => {
      if (env && !crosswordIndex.value) {
        crosswordIndex.value =
          readStored(INDEX_CACHE, readCrosswordIndex);
      }
    },

    {
      immediate: true,
    }
  );

  watch(
    environment,

    (current, previous) => {
      if (current && !previous) {
        void loadIndex();
      }
    }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void loadIndex();
    }
  });
}
