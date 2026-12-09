import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import { environmentEstablished } from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

import {
  readCrosswordSolution,
  solutionFile,
  type CrosswordSolution,
} from "@/features/crosswords/contracts/crosswordSolution";

import { gridHash } from "@/features/crosswords/model/gridHash";

/* =========================
   Solutions

   Read from the store at the first « Vérifier » or « Révéler »
   of a puzzle, only once solutionAvailable (the day after the
   issue, docs/games-contract.md §4.7), then kept on the device
   (ht:<envId>:crosswords.solution.<id>) for offline use. A
   solution must give the solutionHash of the puzzle: a kept
   copy of an earlier publication is read again. Removed with
   the puzzle (puzzleData.ts).
========================= */

export const SOLUTION_PREFIX = "crosswords.solution.";

export class SolutionMissingError extends Error {
  constructor(id: string) {
    super(`Solution of ${id} not published`);
    this.name = "SolutionMissingError";
  }
}

async function matchesPuzzle(
  solution: CrosswordSolution,
  crossword: Crossword
): Promise<boolean> {
  return !crossword.solutionHash || await gridHash(solution.rows) === crossword.solutionHash;
}

/* Solution of the puzzle; null offline when the device has no copy. */
export async function loadSolution(
  crossword: Crossword
): Promise<CrosswordSolution | null> {
  const kept =
    readStored(SOLUTION_PREFIX + crossword.id, raw => readCrosswordSolution(raw, crossword));

  if (kept && await matchesPuzzle(kept, crossword)) {
    return kept;
  }

  if (!environmentEstablished()) {
    return null;
  }

  const raw =
    await readDataJson(solutionFile(crossword.id));

  if (raw === null) {
    throw new SolutionMissingError(crossword.id);
  }

  const solution =
    readCrosswordSolution(raw, crossword);

  if (!await matchesPuzzle(solution, crossword)) {
    throw new Error("la solution ne correspond pas à l'empreinte de la grille");
  }

  writeStored(SOLUTION_PREFIX + crossword.id, raw);

  return solution;
}
