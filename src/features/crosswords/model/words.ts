import type {
  CellPosition,
  Crossword,
  RowLabels,
} from "@/features/crosswords/contracts/crossword";

/* =========================
   Words of a crossword

   A word is a run of at least two open cells, left to right
   in a row (across) or top to bottom in a column (down). Its
   clue is the one of the same rank in the line
   (docs/games-contract.md §4.3); a shorter list (newspaper
   misprint) leaves the last words without a clue.
========================= */

export type Direction = "across" | "down";

export interface Word {
  direction: Direction;

  /* Row (across) or column (down). */
  line: number;

  /* Rank in the line, from 0. */
  rank: number;

  /* Number of words in the line. */
  lineCount: number;

  cells: CellPosition[];
  clue: string | null;
}

export interface WordMap {
  /* Across words, then down words, in reading order. */
  words: Word[];

  /* Word through a cell in a direction; null for a cell alone in that direction. */
  wordAt(cell: CellPosition, direction: Direction): Word | null;
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function romanNumeral(
  value: number
): string {
  let rest = value;
  let numeral = "";

  for (const [amount, symbol] of ROMAN) {
    while (rest >= amount) {
      numeral += symbol;
      rest -= amount;
    }
  }

  return numeral;
}

/*
  « Ligne A » label: A, B, … (or I, II, … in Le Temps) for rows,
  1, 2, … for columns.
*/
export function lineLabel(
  direction: Direction,
  line: number,
  rowLabels: RowLabels = "letters"
): string {
  if (direction === "down") {
    return String(line + 1);
  }

  return rowLabels === "roman"
    ? romanNumeral(line + 1)
    : String.fromCharCode(65 + line);
}

function lineWords(
  direction: Direction,
  line: number,
  length: number,
  isBlock: (index: number) => boolean,
  position: (index: number) => CellPosition,
  clues: string[]
): Word[] {
  const runs: CellPosition[][] = [];

  let run: CellPosition[] = [];

  for (let index = 0; index <= length; index++) {
    if (index < length && !isBlock(index)) {
      run.push(position(index));
      continue;
    }

    if (run.length >= 2) {
      runs.push(run);
    }

    run = [];
  }

  return runs.map((cells, rank) => ({
    direction,
    line,
    rank,
    lineCount: runs.length,
    cells,
    clue: clues[rank]?.trim() || null,
  }));
}

export function buildWords(
  crossword: Crossword
): WordMap {
  const { width, height, blocks, clues } = crossword;

  const across =
    Array.from({ length: height }, (_, row) =>
      lineWords("across", row, width, column => blocks[row][column], column => ({ row, column }), clues.across[row])
    ).flat();

  const down =
    Array.from({ length: width }, (_, column) =>
      lineWords("down", column, height, row => blocks[row][column], row => ({ row, column }), clues.down[column])
    ).flat();

  const index =
    new Map<string, Word>();

  for (const word of [...across, ...down]) {
    for (const cell of word.cells) {
      index.set(`${word.direction}:${cell.row}:${cell.column}`, word);
    }
  }

  return {
    words: [...across, ...down],

    wordAt(cell, direction) {
      return index.get(`${direction}:${cell.row}:${cell.column}`) ?? null;
    },
  };
}
