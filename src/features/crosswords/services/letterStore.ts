import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import { asArray, asObject, asString } from "@/core/contracts/read";

import { BLOCK, type Crossword } from "@/features/crosswords/contracts/crossword";

/* =========================
   Letters entered, kept on the device

   ht:<envId>:crosswords.letters.<player>.<id>, in the form of
   the progress file (docs/games-contract.md §5): one string
   per row, "." for an empty cell, "#" for a black cell,
   otherwise the letter. Removed with the puzzle when the Mac
   no longer publishes it (puzzleData.ts).
========================= */

export const EMPTY = ".";

export const LETTERS_PREFIX = "crosswords.letters.";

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
export function emptyLetters(
  crossword: Crossword
): string[][] {
  return crossword.blocks.map(row => row.map(block => (block ? BLOCK : EMPTY)));
}

/* Stored letters of the player, or an empty grid when missing or not matching the puzzle. */
export function loadLetters(
  crossword: Crossword,
  player: string
): string[][] {
  const empty =
    emptyLetters(crossword);

  const rows =
    readStored(lettersName(player, crossword.id), raw => asArray(asObject(raw)?.letters).map(row => asString(row)));

  if (!rows || rows.length !== crossword.height) {
    return empty;
  }

  return empty.map((row, rowIndex) =>
    row.map((cell, column) => {
      const stored =
        rows[rowIndex].charAt(column);

      return cell === BLOCK || !/^[A-Z]$/.test(stored)
        ? cell
        : stored;
    })
  );
}

export function saveLetters(
  crossword: Crossword,
  player: string,
  letters: string[][]
) {
  writeStored(lettersName(player, crossword.id), {
    id: crossword.id,
    updatedAt: new Date().toISOString(),
    letters: letters.map(row => row.join("")),
  });
}
