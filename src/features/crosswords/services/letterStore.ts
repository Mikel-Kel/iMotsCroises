import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import {
  asArray,
  asNumber,
  asObject,
  asString,
} from "@/core/contracts/read";

import {
  BLOCK,
  type CellPosition,
  type Crossword,
} from "@/features/crosswords/contracts/crossword";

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
  /* revealed[row][column]: letter given by « Révéler ». */
  revealed: boolean[][];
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

/* Grid of revealed cells from a list of cells (white cells only). */
export function revealedFromCells(
  crossword: Crossword,
  cells: CellPosition[]
): boolean[][] {
  const revealed =
    crossword.blocks.map(row => row.map(() => false));

  for (const { row, column } of cells) {
    if (crossword.blocks[row]?.[column] === false) {
      revealed[row][column] = true;
    }
  }

  return revealed;
}

export function cellsOfRevealed(
  revealed: boolean[][]
): CellPosition[] {
  return revealed.flatMap((row, rowIndex) =>
    row.flatMap((isRevealed, column) => (isRevealed ? [{ row: rowIndex, column }] : []))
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

      const revealed =
        asArray(object?.revealed).map(cell => ({
          row: asNumber(asObject(cell)?.row, -1),
          column: asNumber(asObject(cell)?.column, -1),
        }));

      return object && rows.length === crossword.height
        ? {
            updatedAt: asString(object.updatedAt) || null,
            letters: lettersFromRows(crossword, rows),
            revealed: revealedFromCells(crossword, revealed),
            completedAt: asString(object.completedAt) || null,
            /* Copies kept before the store sync: sent once. */
            pending: object.pending !== false,
          }
        : null;
    });

  return stored ?? {
    updatedAt: null,
    letters: emptyLetters(crossword),
    revealed: revealedFromCells(crossword, []),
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
    revealed: cellsOfRevealed(progress.revealed),
    completedAt: progress.completedAt,
    pending: progress.pending,
  });
}

/*
  Store copy of the progress kept on the device when it is
  more recent than the copy of the device, and the device has
  nothing left to send (progressPull.ts). Checked against the
  size of the puzzle in the index, the puzzle itself being
  possibly not read yet. True when kept.
*/
export function keepStoreProgress(
  player: string,
  puzzle: { id: string; width: number; height: number },
  raw: unknown
): boolean {
  const object =
    asObject(raw);

  const letters =
    asArray(object?.letters).map(row => asString(row));

  const updatedAt =
    asString(object?.updatedAt);

  if (
    !object ||
    asString(object.id) !== puzzle.id ||
    Number.isNaN(Date.parse(updatedAt)) ||
    letters.length !== puzzle.height ||
    letters.some(row => row.length !== puzzle.width)
  ) {
    return false;
  }

  const name =
    lettersName(player, puzzle.id);

  const local =
    readStored(name, stored => {
      const localObject =
        asObject(stored);

      return localObject
        ? {
            updatedAt: asString(localObject.updatedAt),
            pending: localObject.pending !== false,
          }
        : null;
    });

  if (
    local &&
    (local.pending || Date.parse(updatedAt) <= (Date.parse(local.updatedAt) || 0))
  ) {
    return false;
  }

  writeStored(name, {
    id: puzzle.id,
    updatedAt,
    letters,
    revealed: asArray(object.revealed).map(cell => ({
      row: asNumber(asObject(cell)?.row, -1),
      column: asNumber(asObject(cell)?.column, -1),
    })),
    completedAt: asString(object.completedAt) || null,
    pending: false,
  });

  return true;
}

/*
  State of a puzzle for the list, from the copy of the device:
  nothing entered, started, filled but not right, or right
  (completedAt, revealed cells included).
*/
export type ProgressStatus = "new" | "started" | "filled" | "solved";

export function progressStatus(
  player: string,
  id: string
): ProgressStatus {
  return readStored(lettersName(player, id), raw => {
    const object =
      asObject(raw);

    if (asString(object?.completedAt)) {
      return "solved";
    }

    const cells =
      asArray(object?.letters).map(row => asString(row)).join("");

    if (!/[A-Z]/.test(cells)) {
      return "new";
    }

    return cells.includes(EMPTY) ? "started" : "filled";
  }) ?? "new";
}
