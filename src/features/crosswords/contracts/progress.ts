import {
  asArray,
  asObject,
  asString,
} from "@/core/contracts/read";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

/* =========================
   Progress of a player (docs/games-contract.md §5)

   games/progress/<player>/crosswords/<id>.json, written by the
   PWA, read back when a puzzle opens and when the app returns
   to the foreground. One string per row: "." empty cell, "#"
   black cell, otherwise the letter. The last write wins.
========================= */

export const PROGRESS_VERSION = 1;

export interface CrosswordProgress {
  id: string;
  updatedAt: string;
  device: string;
  letters: string[];
  completedAt: string | null;
}

export function progressFile(
  player: string,
  id: string
): string {
  return `games/progress/${player}/crosswords/${id}.json`;
}

/*
  Progress of the file, null when it does not match the puzzle
  (other id, other size, no valid date): the player's grid on
  the device is then kept and written over it.
*/
export function readProgress(
  raw: unknown,
  crossword: Crossword
): CrosswordProgress | null {
  const object =
    asObject(raw);

  const letters =
    asArray(object?.letters).map(row => asString(row));

  const updatedAt =
    asString(object?.updatedAt);

  if (
    !object ||
    asString(object.id) !== crossword.id ||
    Number.isNaN(Date.parse(updatedAt)) ||
    letters.length !== crossword.height ||
    letters.some(row => row.length !== crossword.width)
  ) {
    return null;
  }

  const completedAt =
    asString(object.completedAt);

  return {
    id: crossword.id,
    updatedAt,
    device: asString(object.device),
    letters,
    completedAt: completedAt || null,
  };
}

/* Content of the file; revealed cells come with « Révéler ». */
export function progressJson(
  progress: CrosswordProgress
): unknown {
  return {
    version: PROGRESS_VERSION,
    id: progress.id,
    updatedAt: progress.updatedAt,
    device: progress.device,
    letters: progress.letters,
    revealed: [],
    completedAt: progress.completedAt,
  };
}
