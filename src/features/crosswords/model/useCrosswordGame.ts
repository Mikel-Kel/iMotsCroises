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
  gridHash,
  wordHash,
} from "@/features/crosswords/model/gridHash";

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

   With the solution (from the day after the issue): « Vérifier »
   marks the wrong letters of the cell, the word or the grid
   until they change; « Révéler » writes their letters, and the
   revealed cells can no longer be changed. The day of the
   issue, « Vérifier » the word or the grid compares word
   hashes instead (checkWords, setting of « Réglages »).

   Moves: a cell touched again switches direction; a letter
   goes to the next open cell of the word, empty or marked
   wrong (from the start of the word when the open cells are
   behind); once the word is complete, to the first open cell
   of the next incomplete word. Typing over a complete word goes cell by cell. Erasing
   goes back; an arrow across the current direction first
   switches direction, then moves to the next open cell.
========================= */

/* "filled": grid filled, its solution not known yet (Le Temps, docs/games-contract.md §4.8). */
export type CheckResult = "correct" | "wrong" | "filled";

export type HelpAction = "check" | "reveal";

export type HelpScope = "cell" | "word" | "grid";

function cellKey(
  cell: CellPosition
): string {
  return `${cell.row}:${cell.column}`;
}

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

  const revealed =
    ref(stored.revealed);

  const completedAt =
    ref(stored.completedAt);

  /* Cells marked wrong by « Vérifier », until their letter changes. */
  const wrongCells =
    ref(new Set<string>());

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
      new Set((currentWord.value?.cells ?? []).map(cellKey))
    );

  function inCurrentWord(
    cell: CellPosition
  ): boolean {
    return currentCells.value.has(cellKey(cell));
  }

  function isRevealed(
    cell: CellPosition
  ): boolean {
    return revealed.value[cell.row][cell.column];
  }

  function isWrong(
    cell: CellPosition
  ): boolean {
    return wrongCells.value.has(cellKey(cell));
  }

  const revealedCount =
    computed(() => revealed.value.reduce((count, row) => count + row.filter(Boolean).length, 0));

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

  /* First open cell of the word, otherwise its first cell. */
  function selectWord(
    word: Word
  ) {
    const target =
      word.cells.find(isOpen) ?? word.cells[0];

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

  /* Revealed cells keep their letter. */
  function setLetter(
    cell: CellPosition,
    value: string
  ) {
    if (isRevealed(cell)) {
      return;
    }

    letters.value[cell.row][cell.column] = value;
    wrongCells.value.delete(cellKey(cell));
  }

  function input(
    letter: string
  ) {
    const value =
      letter.toUpperCase();

    if (!/^[A-Z]$/.test(value)) {
      return;
    }

    const cell =
      cursor.value;

    const wasOpen =
      isOpen(cell);

    setLetter(cell, value);

    const word =
      currentWord.value;

    if (!word) {
      return;
    }

    const index =
      word.cells.findIndex(other => sameCell(other, cell));

    const openCell =
      word.cells.slice(index + 1).find(isOpen) ?? word.cells.find(isOpen);

    if (openCell) {
      cursor.value = openCell;
      return;
    }

    const next =
      wasOpen ? null : neighbourInWord(1);

    if (next) {
      cursor.value = next;
    } else {
      nextIncompleteWord(word);
    }
  }

  function isEmpty(
    cell: CellPosition
  ): boolean {
    return letters.value[cell.row][cell.column] === EMPTY;
  }

  /* Cell to fill: empty, or marked wrong by « Vérifier » (its letter is to be replaced). */
  function isOpen(
    cell: CellPosition
  ): boolean {
    return isEmpty(cell) || isWrong(cell);
  }

  /* First open cell of the next word with one; the grid complete: the cursor stays. */
  function nextIncompleteWord(
    word: Word
  ) {
    const count =
      map.words.length;

    const start =
      map.words.indexOf(word);

    for (let step = 1; step < count; step++) {
      const candidate =
        map.words[(start + step) % count];

      if (candidate.cells.some(isOpen)) {
        selectWord(candidate);
        return;
      }
    }
  }

  function erase() {
    const cell =
      cursor.value;

    if (letters.value[cell.row][cell.column] !== EMPTY && !isRevealed(cell)) {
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

  function cellsOf(
    scope: HelpScope
  ): CellPosition[] {
    if (scope === "cell") {
      return isBlock(cursor.value) ? [] : [cursor.value];
    }

    if (scope === "word") {
      return currentWord.value?.cells ?? [];
    }

    return crossword.blocks.flatMap((row, rowIndex) =>
      row.flatMap((block, column) => (block ? [] : [{ row: rowIndex, column }]))
    );
  }

  /* Marks the wrong letters of the scope; counts of letters checked and wrong. */
  function check(
    scope: HelpScope,
    solution: string[]
  ): { checked: number; wrong: number } {
    const marks =
      new Set(wrongCells.value);

    let checked = 0;
    let wrong = 0;

    for (const cell of cellsOf(scope)) {
      const letter =
        letters.value[cell.row][cell.column];

      if (letter === EMPTY) {
        continue;
      }

      checked += 1;

      if (letter === solution[cell.row].charAt(cell.column)) {
        marks.delete(cellKey(cell));
      } else {
        wrong += 1;
        marks.add(cellKey(cell));
      }
    }

    wrongCells.value = marks;

    return { checked, wrong };
  }

  /*
    Day of the issue, without the solution: compares the hash of
    each complete word of the scope (current word or whole grid)
    with wordHashes. A wrong word is marked on all its cells,
    except those of a right crossing word. Counts of words
    checked and wrong.
  */
  async function checkWords(
    scope: "word" | "grid",
    hashes: NonNullable<Crossword["wordHashes"]>
  ): Promise<{ checked: number; wrong: number }> {
    const scoped =
      scope === "word"
        ? (currentWord.value ? [currentWord.value] : [])
        : map.words;

    const right =
      new Set<string>();

    const wrongWords: Word[] = [];

    let checked = 0;

    for (const word of scoped) {
      const text =
        word.cells.map(cell => letters.value[cell.row][cell.column]).join("");

      const expected =
        hashes[word.direction][word.line]?.[word.rank];

      if (!expected || text.includes(EMPTY)) {
        continue;
      }

      checked += 1;

      if (await wordHash(crossword.id, word.direction, word.line, word.rank, text) === expected) {
        word.cells.forEach(cell => right.add(cellKey(cell)));
      } else {
        wrongWords.push(word);
      }
    }

    const marks =
      new Set(wrongCells.value);

    right.forEach(key => marks.delete(key));

    for (const word of wrongWords) {
      word.cells
        .map(cellKey)
        .filter(key => !right.has(key))
        .forEach(key => marks.add(key));
    }

    wrongCells.value = marks;

    return { checked, wrong: wrongWords.length };
  }

  /* Writes the letters of the scope; revealed cells are kept. */
  function reveal(
    scope: HelpScope,
    solution: string[]
  ) {
    for (const cell of cellsOf(scope)) {
      const letter =
        solution[cell.row].charAt(cell.column);

      if (letters.value[cell.row][cell.column] !== letter) {
        letters.value[cell.row][cell.column] = letter;
        revealed.value[cell.row][cell.column] = true;
      }

      wrongCells.value.delete(cellKey(cell));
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

      if (!filled.value) {
        result.value = null;
        completedAt.value = null;
        return;
      }

      if (!crossword.solutionHash) {
        result.value = "filled";
        completedAt.value = null;
        return;
      }

      const hash =
        await gridHash(current.map(row => row.join("")));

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

  useProgressSync(crossword, player, stored, letters, revealed, completedAt);

  return {
    rowLabels: crossword.rowLabels,
    words: map.words,
    letters,
    cursor,
    direction,
    currentWord,
    result,
    revealedCount,
    inCurrentWord,
    isRevealed,
    isWrong,
    check,
    checkWords,
    reveal,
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
