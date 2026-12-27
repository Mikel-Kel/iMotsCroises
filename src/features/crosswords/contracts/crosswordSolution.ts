import {
  asArray,
  asObject,
  asString,
  ContractError,
} from "@/core/contracts/read";

import {
  BLOCK,
  type Crossword,
} from "@/features/crosswords/contracts/crossword";

/* =========================
   games/crosswords/<id>-solution.json

   Published by the Mac from the day after the issue
   (docs/games-contract.md §4.4, §4.7): one string per row,
   letters A–Z, "#" on the black cells of the puzzle. Read only
   on an action of the player (verify, reveal).
========================= */

export function solutionFile(
  id: string
): string {
  return `games/crosswords/${id}-solution.json`;
}

export interface CrosswordSolution {
  id: string;
  rows: string[];
  /* "" without a mystery word (Le Temps). */
  mysteryWord: string;
}

/* The solution of the puzzle; ContractError when it does not match it. */
export function readCrosswordSolution(
  raw: unknown,
  crossword: Crossword
): CrosswordSolution {
  const fileName =
    solutionFile(crossword.id);

  const root =
    asObject(raw);

  if (!root || asString(root.id) !== crossword.id) {
    throw new ContractError(fileName, "id missing or not matching the puzzle");
  }

  const rows =
    asArray(root.solution).map(row => asString(row));

  const matches =
    rows.length === crossword.height &&
    rows.every((row, rowIndex) =>
      row.length === crossword.width &&
      [...row].every((letter, column) =>
        crossword.blocks[rowIndex][column]
          ? letter === BLOCK
          : /^[A-Z]$/.test(letter)
      )
    );

  if (!matches) {
    throw new ContractError(fileName, "solution not matching the grid");
  }

  return {
    id: crossword.id,
    rows,
    mysteryWord: asString(root.mysteryWord),
  };
}
