import {
  computed,
  ref,
  watch,
} from "vue";

import type {
  CellPosition,
  Crossword,
} from "@/features/crosswords/contracts/crossword";

import {
  buildWords,
  type Direction,
  type Word,
} from "@/features/crosswords/model/words";

import {
  EMPTY,
  loadLocalProgress,
} from "@/features/crosswords/services/letterStore";

import { useProgressSync } from "@/features/crosswords/services/progressSync";

/* =========================
   A crossword being played

   Cursor (cell and direction), letters entered, kept on the
   device and in the store (progressSync.ts), and the final
   check: once every cell is filled, the SHA-256 of the rows is
   compared with solutionHash (docs/games-contract.md §4.3),
   without reading the solution; a correct grid gets its
   completedAt.

   Moves: a cell touched again switches direction; a letter
   goes to the next cell of the word, erasing goes back; an
   arrow across the current direction first switches
   direction, then moves to the next open cell.
========================= */

export type CheckResult = "correct" | "wrong";

function sameCell(
  a: CellPosition,
  b: CellPosition
): boolean {
  return a.row === b.row && a.column === b.column;
}

function otherDirection(
  direction: Direction
): Direction {
  return direction === "across" ? "down" : "across";
}

async function sha256Hex(
  text: string
): Promise<string> {
  const digest =
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function useCrosswordGame(
  crossword: Crossword,
  player: string
) {
  const map =
    buildWords(crossword);

  const stored =
    loadLocalProgress(crossword, player);

  const letters =
    ref(stored.letters);

  const completedAt =
    ref(stored.completedAt);

  const firstWord =
    map.words[0] ?? null;

  const cursor =
    ref<CellPosition>(firstWord?.cells[0] ?? { row: 0, column: 0 });

  const direction =
    ref<Direction>(firstWord?.direction ?? "across");

  const result =
    ref<CheckResult | null>(null);

  function isBlock(
    cell: CellPosition
  ): boolean {
    return crossword.blocks[cell.row][cell.column];
  }

  /* Word of the cursor in its direction, otherwise in the other one. */
  const currentWord =
    computed<Word | null>(() =>
      map.wordAt(cursor.value, direction.value) ??
      map.wordAt(cursor.value, otherDirection(direction.value))
    );

  const currentCells =
    computed(() =>
      new Set((currentWord.value?.cells ?? []).map(cell => `${cell.row}:${cell.column}`))
    );

  function inCurrentWord(
    cell: CellPosition
  ): boolean {
    return currentCells.value.has(`${cell.row}:${cell.column}`);
  }

  /* Keeps the direction when the cell has a word in it, otherwise takes the other one. */
  function place(
    cell: CellPosition,
    preferred: Direction
  ) {
    cursor.value = cell;

    direction.value =
      map.wordAt(cell, preferred) || !map.wordAt(cell, otherDirection(preferred))
        ? preferred
        : otherDirection(preferred);
  }

  function selectCell(
    cell: CellPosition
  ) {
    if (isBlock(cell)) {
      return;
    }

    if (sameCell(cell, cursor.value)) {
      toggleDirection();
      return;
    }

    place(cell, direction.value);
  }

  function toggleDirection() {
    const other =
      otherDirection(direction.value);

    if (map.wordAt(cursor.value, other)) {
      direction.value = other;
    }
  }

  /* First empty cell of the word, otherwise its first cell. */
  function selectWord(
    word: Word
  ) {
    const target =
      word.cells.find(cell => letters.value[cell.row][cell.column] === EMPTY) ?? word.cells[0];

    cursor.value = target;
    direction.value = word.direction;
  }

  function stepWord(
    delta: 1 | -1
  ) {
    const word =
      currentWord.value;

    const count =
      map.words.length;

    if (!count) {
      return;
    }

    const index =
      word ? map.words.indexOf(word) : -1;

    selectWord(map.words[(index + delta + count) % count]);
  }

  function neighbourInWord(
    delta: 1 | -1
  ): CellPosition | null {
    const cells =
      currentWord.value?.cells ?? [];

    const index =
      cells.findIndex(cell => sameCell(cell, cursor.value));

    return index >= 0
      ? cells[index + delta] ?? null
      : null;
  }

  function setLetter(
    cell: CellPosition,
    value: string
  ) {
    letters.value[cell.row][cell.column] = value;
  }

  function input(
    letter: string
  ) {
    const value =
      letter.toUpperCase();

    if (!/^[A-Z]$/.test(value)) {
      return;
    }

    setLetter(cursor.value, value);

    const next =
      neighbourInWord(1);

    if (next) {
      cursor.value = next;
    }
  }

  function erase() {
    const cell =
      cursor.value;

    if (letters.value[cell.row][cell.column] !== EMPTY) {
      setLetter(cell, EMPTY);
      return;
    }

    const previous =
      neighbourInWord(-1);

    if (previous) {
      cursor.value = previous;
      setLetter(previous, EMPTY);
    }
  }

  /* Arrow keys of a physical keyboard. */
  function move(
    rowDelta: number,
    columnDelta: number
  ) {
    const wanted: Direction =
      columnDelta !== 0 ? "across" : "down";

    if (wanted !== direction.value && map.wordAt(cursor.value, wanted)) {
      direction.value = wanted;
      return;
    }

    let row = cursor.value.row + rowDelta;
    let column = cursor.value.column + columnDelta;

    while (row >= 0 && row < crossword.height && column >= 0 && column < crossword.width) {
      if (!crossword.blocks[row][column]) {
        place({ row, column }, wanted);
        return;
      }

      row += rowDelta;
      column += columnDelta;
    }
  }

  const filled =
    computed(() =>
      letters.value.every(row => row.every(cell => cell !== EMPTY))
    );

  let checkRun = 0;

  watch(
    letters,

    async current => {
      const run =
        ++checkRun;

      if (!filled.value || !crossword.solutionHash) {
        result.value = null;
        completedAt.value = null;
        return;
      }

      const hash =
        await sha256Hex(current.map(row => row.join("")).join("\n"));

      if (run !== checkRun) {
        return;
      }

      result.value =
        hash === crossword.solutionHash ? "correct" : "wrong";

      completedAt.value =
        result.value === "correct"
          ? completedAt.value ?? new Date().toISOString()
          : null;
    },

    {
      deep: true,
      immediate: true,
    }
  );

  useProgressSync(crossword, player, stored, letters, completedAt);

  return {
    words: map.words,
    letters,
    cursor,
    direction,
    currentWord,
    result,
    inCurrentWord,
    selectCell,
    selectWord,
    toggleDirection,
    stepWord,
    input,
    erase,
    move,
  };
}

export type CrosswordGame = ReturnType<typeof useCrosswordGame>;
