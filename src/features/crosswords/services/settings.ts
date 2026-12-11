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
   « Réglages » (CrosswordsSettings.vue), applied at once to the
   open grid.
   - mysteryWord: play with the mystery word, grey cells
     numbered 1…N as printed (default); otherwise plain cells.
   - letterFont, letterSize, letterWeight: letters of the grid,
     fonts present on iOS and macOS (nothing downloaded). The
     size also sets the cells: a small font gets smaller cells
     (more compact grid); medium and large take the whole room.
   - errorStyle, errorColor: wrong letters after « Vérifier ».
   - sameDayCheck: « Vérifier » the word or the grid the day of
     the issue, by word hashes (off by default); the cell and
     « Révéler » stay for the day after.
========================= */

const SETTINGS_NAME = "crosswords.settings";

export type LetterFont = "system" | "rounded" | "serif" | "mono" | "hand";
export type LetterSize = "small" | "medium" | "large";
export type LetterWeight = "light" | "regular" | "medium" | "bold";
export type ErrorStyle = "text" | "fill" | "strike";
export type ErrorColor = "red" | "orange" | "violet";

export type CrosswordSettings = {
  mysteryWord: boolean;
  letterFont: LetterFont;
  letterSize: LetterSize;
  letterWeight: LetterWeight;
  errorStyle: ErrorStyle;
  errorColor: ErrorColor;
  sameDayCheck: boolean;
};

const DEFAULTS: CrosswordSettings = {
  mysteryWord: true,
  letterFont: "system",
  letterSize: "medium",
  letterWeight: "regular",
  errorStyle: "fill",
  errorColor: "red",
  sameDayCheck: false,
};

export const LETTER_FONTS: { value: LetterFont; label: string; family: string }[] = [
  { value: "system", label: "Système", family: "system-ui, -apple-system, sans-serif" },
  { value: "rounded", label: "Arrondie", family: "ui-rounded, \"SF Pro Rounded\", system-ui, sans-serif" },
  { value: "serif", label: "Journal", family: "ui-serif, \"New York\", Georgia, serif" },
  { value: "mono", label: "Machine à écrire", family: "ui-monospace, \"SF Mono\", Menlo, monospace" },
  { value: "hand", label: "Manuscrite", family: "\"Chalkboard SE\", Chalkboard, \"Marker Felt\", cursive" },
];

/*
  letter: height of the letter, share of the cell; cell: share
  of the cell that fits the screen.
*/
export const LETTER_SIZES: { value: LetterSize; label: string; letter: number; cell: number }[] = [
  { value: "small", label: "Petite", letter: 0.5, cell: 0.85 },
  { value: "medium", label: "Moyenne", letter: 0.6, cell: 1 },
  { value: "large", label: "Grande", letter: 0.7, cell: 1 },
];

export const LETTER_WEIGHTS: { value: LetterWeight; label: string; weight: number }[] = [
  { value: "light", label: "Fine", weight: 300 },
  { value: "regular", label: "Normale", weight: 400 },
  { value: "medium", label: "Appuyée", weight: 500 },
  { value: "bold", label: "Grasse", weight: 700 },
];

export const ERROR_STYLES: { value: ErrorStyle; label: string }[] = [
  { value: "text", label: "Lettre" },
  { value: "fill", label: "Fond" },
  { value: "strike", label: "Barrée" },
];

export const ERROR_COLORS: { value: ErrorColor; label: string }[] = [
  { value: "red", label: "Rouge" },
  { value: "orange", label: "Orange" },
  { value: "violet", label: "Violet" },
];

function oneOf<T extends string>(
  value: unknown,
  choices: { value: T }[],
  fallback: T
): T {
  return choices.some(choice => choice.value === value)
    ? value as T
    : fallback;
}

function readSettings(
  raw: unknown
): CrosswordSettings {
  const value =
    (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {
    mysteryWord: typeof value.mysteryWord === "boolean" ? value.mysteryWord : DEFAULTS.mysteryWord,
    letterFont: oneOf(value.letterFont, LETTER_FONTS, DEFAULTS.letterFont),
    letterSize: oneOf(value.letterSize, LETTER_SIZES, DEFAULTS.letterSize),
    letterWeight: oneOf(value.letterWeight, LETTER_WEIGHTS, DEFAULTS.letterWeight),
    errorStyle: oneOf(value.errorStyle, ERROR_STYLES, DEFAULTS.errorStyle),
    errorColor: oneOf(value.errorColor, ERROR_COLORS, DEFAULTS.errorColor),
    sameDayCheck: typeof value.sameDayCheck === "boolean" ? value.sameDayCheck : DEFAULTS.sameDayCheck,
  };
}

const current =
  ref<CrosswordSettings>({ ...DEFAULTS });

export const crosswordSettings =
  readonly(current);

export function updateSettings(
  change: Partial<CrosswordSettings>
) {
  current.value = { ...current.value, ...change };
  writeStored(SETTINGS_NAME, current.value);
}

/* Share of the fitting cell kept for the chosen letter size. */
export function cellShare(
  settings: CrosswordSettings
): number {
  return LETTER_SIZES.find(size => size.value === settings.letterSize)?.cell ?? 1;
}

/*
  CSS variables of the letters and of the wrong cells, set on
  the grid (and on the preview of « Réglages »).
*/
export function appearanceStyle(
  settings: CrosswordSettings
): Record<string, string> {
  const font =
    LETTER_FONTS.find(entry => entry.value === settings.letterFont) ?? LETTER_FONTS[0];

  const size =
    LETTER_SIZES.find(entry => entry.value === settings.letterSize) ?? LETTER_SIZES[1];

  const weight =
    LETTER_WEIGHTS.find(entry => entry.value === settings.letterWeight) ?? LETTER_WEIGHTS[1];

  return {
    "--letter-family": font.family,
    "--letter-size": String(size.letter),
    "--letter-weight": String(weight.weight),
    "--wrong": `var(--grid-wrong-${settings.errorColor})`,
    "--wrong-bg": `var(--grid-wrong-${settings.errorColor}-bg)`,
  };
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
