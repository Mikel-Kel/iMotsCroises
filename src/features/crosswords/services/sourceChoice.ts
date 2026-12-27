import {
  readonly,
  ref,
  watch,
} from "vue";

import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import { storedEnvId } from "@/core/services/environment/environmentState";

import {
  readSource,
  type CrosswordSource,
} from "@/features/crosswords/contracts/crosswordIndex";

/* =========================
   Newspaper shown in the list

   24 heures or Le Temps, chosen by the logos above the list
   (PuzzleList.vue); kept on the device
   (ht:<envId>:crosswords.source), 24 heures by default.
========================= */

const SOURCE_NAME = "crosswords.source";

const current =
  ref<CrosswordSource>("24heures");

export const chosenSource =
  readonly(current);

export function chooseSource(
  source: CrosswordSource
) {
  current.value = source;
  writeStored(SOURCE_NAME, source);
}

/* Set once at start-up (crosswords.ts): read again for each environment. */
export function startSourceWatch() {
  watch(
    storedEnvId,

    env => {
      current.value =
        env
          ? readStored(SOURCE_NAME, readSource) ?? "24heures"
          : "24heures";
    },

    {
      immediate: true,
    }
  );
}
