import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import {
  asArray,
  asObject,
  asString,
} from "@/core/contracts/read";

import { BLOCK, type Crossword } from "@/features/crosswords/contracts/crossword";

/* =========================
   Progress kept on the device

   ht:<envId>:crosswords.letters.<player>.<id>, in the form of
   the progress file (docs/games-contract.md §5), plus
   « pending »: changes not yet written in the store
   (progressSync.ts). Removed with the puzzle when the Mac no
   longer publishes it (puzzleData.ts).
========================= */

export const EMPTY = ".";

export const LETTERS_PREFIX = "crosswords.letters.";

export interface LocalProgress {
  /* null: nothing entered on this device yet. */
  updatedAt: string | null;
  letters: string[][];
  completedAt: string | null;
  pending: boolean;
}

function lettersName(
  player: string,
  id: string
): string {
  return `${LETTERS_PREFIX}${player}.${id}`;
}

/* Id of the puzzle of a stored name (the player has no "."). */
export function puzzleIdOfLettersName(
  name: string
): string {
  return name.slice(LETTERS_PREFIX.length).split(".").slice(1).join(".");
}

/* Empty grid: "#" on black cells, "." elsewhere. */
function emptyLetters(
  crossword: Crossword
): string[][] {
  return crossword.blocks.map(row => row.map(block => (block ? BLOCK : EMPTY)));
}

/* Grid of the puzzle from rows of a file: letters A–Z kept, anything else empty. */
export function lettersFromRows(
  crossword: Crossword,
  rows: string[]
): string[][] {
  return emptyLetters(crossword).map((row, rowIndex) =>
    row.map((cell, column) => {
      const stored =
        (rows[rowIndex] ?? "").charAt(column);

      return cell === BLOCK || !/^[A-Z]$/.test(stored)
        ? cell
        : stored;
    })
  );
}

export function rowsOfLetters(
  letters: string[][]
): string[] {
  return letters.map(row => row.join(""));
}

/* Progress of the player on the device, an empty grid when missing or not matching the puzzle. */
export function loadLocalProgress(
  crossword: Crossword,
  player: string
): LocalProgress {
  const stored =
    readStored(lettersName(player, crossword.id), raw => {
      const object =
        asObject(raw);

      const rows =
        asArray(object?.letters).map(row => asString(row));

      return object && rows.length === crossword.height
        ? {
            updatedAt: asString(object.updatedAt) || null,
            letters: lettersFromRows(crossword, rows),
            completedAt: asString(object.completedAt) || null,
            /* Copies kept before the store sync: sent once. */
            pending: object.pending !== false,
          }
        : null;
    });

  return stored ?? {
    updatedAt: null,
    letters: emptyLetters(crossword),
    completedAt: null,
    pending: false,
  };
}

export function saveLocalProgress(
  crossword: Crossword,
  player: string,
  progress: LocalProgress
) {
  writeStored(lettersName(player, crossword.id), {
    id: crossword.id,
    updatedAt: progress.updatedAt,
    letters: rowsOfLetters(progress.letters),
    completedAt: progress.completedAt,
    pending: progress.pending,
  });
}
