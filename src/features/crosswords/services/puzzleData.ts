import {
  readStored,
  removeStored,
  storedNames,
  writeStored,
} from "@/core/services/environment/browserStorage";

import { environmentEstablished } from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import {
  crosswordFile,
  readCrossword,
  type Crossword,
} from "@/features/crosswords/contracts/crossword";

import type { CrosswordIndex } from "@/features/crosswords/contracts/crosswordIndex";

import {
  LETTERS_PREFIX,
  puzzleIdOfLettersName,
} from "./letterStore";

/* =========================
   Puzzles

   games/crosswords/<id>.json, read when the puzzle is
   opened. Copy kept on the device
   (ht:<envId>:crosswords.puzzle.<id>, about 6 KB): an opened
   puzzle can be played offline. The copies and letters of
   puzzles no longer in the index (retention of the Mac) are
   removed when the index is read.
========================= */

const PUZZLE_PREFIX = "crosswords.puzzle.";

export class PuzzleMissingError extends Error {
  constructor(id: string) {
    super(`Puzzle ${id} not published`);
    this.name = "PuzzleMissingError";
  }
}

export function cachedPuzzle(
  id: string
): Crossword | null {
  return readStored(PUZZLE_PREFIX + id, readCrossword);
}

/* Reads the puzzle from the store and keeps a copy; null when the environment is not established. */
export async function fetchPuzzle(
  id: string
): Promise<Crossword | null> {
  if (!environmentEstablished()) {
    return null;
  }

  const raw =
    await readDataJson(crosswordFile(id));

  if (raw === null) {
    throw new PuzzleMissingError(id);
  }

  const crossword =
    readCrossword(raw);

  writeStored(PUZZLE_PREFIX + id, raw);

  return crossword;
}

/* Removes the copies and letters of the puzzles that left the index. */
export function prunePuzzles(
  index: CrosswordIndex
) {
  const kept =
    new Set(index.puzzles.map(entry => entry.id));

  for (const name of storedNames(PUZZLE_PREFIX)) {
    if (!kept.has(name.slice(PUZZLE_PREFIX.length))) {
      removeStored(name);
    }
  }

  for (const name of storedNames(LETTERS_PREFIX)) {
    if (!kept.has(puzzleIdOfLettersName(name))) {
      removeStored(name);
    }
  }
}
