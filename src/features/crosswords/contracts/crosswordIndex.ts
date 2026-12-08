import {
  asArray,
  asBoolean,
  asNumber,
  asObject,
  asString,
  ContractError,
} from "@/core/contracts/read";

/* =========================
   games/crosswords/index.json

   Published by the Mac (../Backend/docs/games-contract.md
   §4.2): one entry per puzzle, most recent first. An entry
   without id or valid date is skipped.
========================= */

export const CROSSWORD_INDEX_FILE = "games/crosswords/index.json";

export interface CrosswordEntry {
  /* raetsel identifier, AAMMJJ. */
  id: string;

  /* Issue date, AAAA-MM-JJ. */
  date: string;

  /* Page in games/pages/, AAAAMMJJ-NN. */
  page: string;

  width: number;
  height: number;
  publishedAt: string;

  /* Solution and page in the store (§4.7). */
  solutionAvailable: boolean;
}

export interface CrosswordIndex {
  updatedAt: string;
  puzzles: CrosswordEntry[];
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function readEntry(
  value: unknown
): CrosswordEntry | null {
  const entry =
    asObject(value);

  const id =
    asString(entry?.id).trim();

  const date =
    asString(entry?.date);

  if (!entry || !id || !ISO_DATE.test(date)) {
    return null;
  }

  return {
    id,
    date,
    page: asString(entry.page),
    width: asNumber(entry.width),
    height: asNumber(entry.height),
    publishedAt: asString(entry.publishedAt),
    solutionAvailable: asBoolean(entry.solutionAvailable),
  };
}

export function readCrosswordIndex(
  raw: unknown
): CrosswordIndex {
  const root =
    asObject(raw);

  if (!root) {
    throw new ContractError(
      CROSSWORD_INDEX_FILE,
      "not an object"
    );
  }

  return {
    updatedAt: asString(root.updatedAt),

    puzzles: asArray(root.puzzles)
      .map(readEntry)
      .filter((entry): entry is CrosswordEntry => entry !== null),
  };
}
