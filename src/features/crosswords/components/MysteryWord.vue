<script setup lang="ts">
import type {
  CellPosition,
  Crossword,
} from "@/features/crosswords/contracts/crossword";

import type { CrosswordGame } from "@/features/crosswords/model/useCrosswordGame";

import { EMPTY } from "@/features/crosswords/services/letterStore";

import {
  appearanceStyle,
  crosswordSettings,
} from "@/features/crosswords/services/settings";

/* =========================
   Mystery word

   One box per grey cell of the grid, numbered 1…N, filled with
   the letter of that cell as the grid is filled. A row under
   the grid on a narrow screen, a column beside it on a wide
   one (PuzzleBoard.vue). Touching a box moves the cursor to
   its cell. Letters as set in « Réglages ».
========================= */

const props =
  defineProps<{
    crossword: Crossword;
    game: CrosswordGame;
    cellSize: number;
    vertical: boolean;
  }>();

function letter(
  cell: CellPosition
): string {
  const value =
    props.game.letters.value[cell.row][cell.column];

  return value === EMPTY ? "" : value;
}

function isCursor(
  cell: CellPosition
): boolean {
  const cursor =
    props.game.cursor.value;

  return cursor.row === cell.row && cursor.column === cell.column;
}
</script>

<template>
  <div
    class="mystery-word"
    :class="{ vertical }"
    :style="{
      ...appearanceStyle(crosswordSettings),
      '--cell': `${cellSize}px`,
    }"
    role="group"
    aria-label="Mot mystère"
  >
    <button
      v-for="(cell, index) in crossword.mysteryCells"
      :key="`${cell.row}:${cell.column}`"
      type="button"
      class="box"
      :class="{ cursor: isCursor(cell) }"
      :aria-label="`Lettre ${index + 1} du mot mystère`"
      @click="game.selectCell(cell)"
    >
      <span class="number">{{ index + 1 }}</span>
      {{ letter(cell) }}
    </button>
  </div>
</template>

<style scoped>
.mystery-word {
  display: flex;
  justify-content: center;
  gap: 3px;

  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.mystery-word.vertical {
  flex-direction: column;
}

.box {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  flex: none;

  width: var(--cell);
  height: var(--cell);
  padding: 0;

  border: 1px solid var(--grid-line);
  border-radius: 0;

  background: var(--grid-mystery);
  color: var(--grid-letter);

  font-family: var(--letter-family);
  font-size: calc(var(--cell) * var(--letter-size));
  font-weight: var(--letter-weight);
  line-height: 1;

  cursor: pointer;
}

.box.cursor {
  background: var(--grid-cursor);
}

.number {
  position: absolute;
  top: 1px;
  left: 2px;

  color: var(--text-soft);
  font-family: system-ui, sans-serif;
  font-size: calc(var(--cell) * 0.28);
  font-weight: 500;
}
</style>
