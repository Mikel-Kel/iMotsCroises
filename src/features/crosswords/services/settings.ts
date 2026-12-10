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

/* =========================
   Settings of the crosswords

   Kept on the device (ht:<envId>:crosswords.settings), shown in
   « Réglages » (CrosswordsSettings.vue).
   - mysteryWord: play with the mystery word, grey cells
     numbered 1…N as printed (default); otherwise plain cells.
========================= */

const SETTINGS_NAME = "crosswords.settings";

type CrosswordSettings = {
  mysteryWord: boolean;
};

const DEFAULTS: CrosswordSettings = {
  mysteryWord: true,
};

function readSettings(
  raw: unknown
): CrosswordSettings {
  const value =
    (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {
    mysteryWord: typeof value.mysteryWord === "boolean" ? value.mysteryWord : DEFAULTS.mysteryWord,
  };
}

const current =
  ref<CrosswordSettings>({ ...DEFAULTS });

export const crosswordSettings =
  readonly(current);

export function setMysteryWord(
  value: boolean
) {
  current.value = { ...current.value, mysteryWord: value };
  writeStored(SETTINGS_NAME, current.value);
}

/* Set once at start-up (crosswords.ts): read again for each environment. */
export function startSettingsWatch() {
  watch(
    storedEnvId,

    env => {
      current.value =
        env
          ? readStored(SETTINGS_NAME, readSettings) ?? { ...DEFAULTS }
          : { ...DEFAULTS };
    },

    {
      immediate: true,
    }
  );
}
