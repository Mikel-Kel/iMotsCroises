import {
  asArray,
  asNumber,
  asObject,
  asString,
  ContractError,
} from "@/core/contracts/read";

import {
  readGridNumber,
  readSource,
  type CrosswordSource,
} from "@/features/crosswords/contracts/crosswordIndex";

/* =========================
   games/crosswords/<id>.json

   The puzzle to fill and its clues, without the solution
   (../Backend/docs/games-contract.md §4.3). Rows A, B, … (or
   I, II, …) from the top, columns 1, 2, … from the left, both
   counted from 0 here.
========================= */

/* Row labels printed by the newspaper: A, B, … or I, II, … (Le Temps). */
export type RowLabels = "letters" | "roman";

export const BLOCK = "#";

export function crosswordFile(
  id: string
): string {
  return `games/crosswords/${id}.json`;
}

export interface CellPosition {
  row: number;
  column: number;
}

export interface Crossword {
  id: string;
  source: CrosswordSource;
  number: number | null;
  date: string;
  page: string;
  rowLabels: RowLabels;
  width: number;
  height: number;

  /* blocks[row][column]: black cell. */
  blocks: boolean[][];

  /* Grey cells, in the order 1…N of the mystery word. */
  mysteryCells: CellPosition[];

  /* across[row] and down[column]: clues of the line, one per word of two cells or more, in order. */
  clues: {
    across: string[][];
    down: string[][];
  };

  warnings: string[];

  /*
    SHA-256 (lowercase hexadecimal) of the solution rows joined
    by "\n"; "" until the solution is known (Le Temps, §4.8).
  */
  solutionHash: string;

  /*
    Hash of each word (model/gridHash.ts), in the shape of the
    clues: verifies a word the day of the issue. null in the
    files published before version 1.5 of the contract, and
    until the solution is known.
  */
  wordHashes: {
    across: string[][];
    down: string[][];
  } | null;
}

function readClueLines(
  value: unknown,
  count: number
): string[][] {
  const lines =
    asArray(value).map(line => asArray(line).map(clue => asString(clue)));

  return Array.from({ length: count }, (_, index) => lines[index] ?? []);
}

function readWordHashes(
  value: unknown,
  height: number,
  width: number
): Crossword["wordHashes"] {
  const hashes =
    asObject(value);

  return hashes
    ? {
        across: readClueLines(hashes.across, height).map(line => line.map(hash => hash.toLowerCase())),
        down: readClueLines(hashes.down, width).map(line => line.map(hash => hash.toLowerCase())),
      }
    : null;
}

export function readCrossword(
  raw: unknown
): Crossword {
  const root =
    asObject(raw);

  const id =
    asString(root?.id).trim();

  const fileName =
    id ? crosswordFile(id) : "games/crosswords/<id>.json";

  if (!root || !id) {
    throw new ContractError(fileName, "id missing");
  }

  const width =
    asNumber(root.width);

  const height =
    asNumber(root.height);

  const rows =
    asArray(root.grid).map(row => asString(row));

  if (
    width < 2 ||
    height < 2 ||
    rows.length !== height ||
    rows.some(row => row.length !== width || !/^[#.]+$/.test(row))
  ) {
    throw new ContractError(fileName, "invalid grid");
  }

  const clues =
    asObject(root.clues);

  return {
    id,
    source: readSource(root.source),
    number: readGridNumber(root.number),
    date: asString(root.date),
    page: asString(root.page),
    rowLabels: root.rowLabels === "roman" ? "roman" : "letters",
    width,
    height,

    blocks:
      rows.map(row => Array.from(row, cell => cell === BLOCK)),

    mysteryCells:
      asArray(root.mysteryCells)
        .map(cell => asObject(cell))
        .map(cell => ({ row: asNumber(cell?.row, -1), column: asNumber(cell?.column, -1) }))
        .filter(cell => cell.row >= 0 && cell.row < height && cell.column >= 0 && cell.column < width),

    clues: {
      across: readClueLines(clues?.across, height),
      down: readClueLines(clues?.down, width),
    },

    warnings:
      asArray(root.warnings).map(warning => asString(warning)).filter(Boolean),

    solutionHash:
      asString(root.solutionHash).toLowerCase(),

    wordHashes:
      readWordHashes(root.wordHashes, height, width),
  };
}
