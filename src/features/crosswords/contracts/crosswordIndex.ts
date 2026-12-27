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

/* Newspaper of a puzzle; missing before version 1.7 of the contract: 24 heures. */
export type CrosswordSource = "24heures" | "letemps";

export function readSource(
  value: unknown
): CrosswordSource {
  return value === "letemps" ? "letemps" : "24heures";
}

/* Grid number (« Grille 265 », Le Temps); null when missing. */
export function readGridNumber(
  value: unknown
): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

export interface CrosswordEntry {
  /* raetsel identifier AAMMJJ (24 heures), T + AAMMJJ (Le Temps). */
  id: string;

  source: CrosswordSource;

  /* Grid number, Le Temps only. */
  number: number | null;

  /* Issue date, AAAA-MM-JJ. */
  date: string;

  /* Page in games/pages/, AAAAMMJJ-NN; "" for Le Temps, whose page is never published. */
  page: string;

  width: number;
  height: number;
  publishedAt: string;

  /* Solution (and page) in the store (§4.7, §4.8). */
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
    source: readSource(entry.source),
    number: readGridNumber(entry.number),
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
