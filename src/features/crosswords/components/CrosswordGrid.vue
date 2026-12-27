<script setup lang="ts">
import { computed } from "vue";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

import type { CrosswordGame } from "@/features/crosswords/model/useCrosswordGame";

import { lineLabel } from "@/features/crosswords/model/words";

import { EMPTY } from "@/features/crosswords/services/letterStore";

import {
  appearanceStyle,
  crosswordSettings,
} from "@/features/crosswords/services/settings";

/* =========================
   Grid

   As printed in the newspaper: column numbers on top, row
   letters on the left, grey cells numbered 1…N for the
   mystery word (unless the mystery word is turned off in
   « Réglages »: plain cells). Letters (font, size, weight) and
   wrong cells (style, colour) as set in « Réglages ». The current word is highlighted, the cursor
   cell more strongly; wrong letters (« Vérifier ») in red,
   revealed cells with a corner mark. Cell size given by the parent (fit to
   the screen, or enlarged by the magnifier).
========================= */

const props =
  defineProps<{
    crossword: Crossword;
    game: CrosswordGame;
    cellSize: number;
  }>();

const mysteryNumbers =
  computed(() =>
    crosswordSettings.value.mysteryWord
      ? new Map(props.crossword.mysteryCells.map((cell, index) => [`${cell.row}:${cell.column}`, index + 1]))
      : new Map<string, number>()
  );

function mysteryNumber(
  row: number,
  column: number
): number | undefined {
  return mysteryNumbers.value.get(`${row}:${column}`);
}

function isCursor(
  row: number,
  column: number
): boolean {
  const cursor =
    props.game.cursor.value;

  return cursor.row === row && cursor.column === column;
}

const columns =
  computed(() => Array.from({ length: props.crossword.width }, (_, column) => column));

const rows =
  computed(() => Array.from({ length: props.crossword.height }, (_, row) => row));
</script>

<template>
  <div
    class="grid"
    :class="`errors-${crosswordSettings.errorStyle}`"
    :style="{
      ...appearanceStyle(crosswordSettings),
      '--cell': `${cellSize}px`,
      '--columns': crossword.width,
    }"
  >
    <span class="corner" />

    <span
      v-for="column in columns"
      :key="`top-${column}`"
      class="label"
    >
      {{ lineLabel("down", column, crossword.rowLabels) }}
    </span>

    <template
      v-for="row in rows"
      :key="`row-${row}`"
    >
      <span
        class="label"
        :class="{ roman: crossword.rowLabels === 'roman' }"
      >
        {{ lineLabel("across", row, crossword.rowLabels) }}
      </span>

      <div
        v-for="column in columns"
        :key="`${row}-${column}`"
        class="cell"
        :class="{
          block: crossword.blocks[row][column],
          mystery: mysteryNumber(row, column) !== undefined,
          word: !crossword.blocks[row][column] && game.inCurrentWord({ row, column }),
          cursor: !crossword.blocks[row][column] && isCursor(row, column),
          wrong: !crossword.blocks[row][column] && game.isWrong({ row, column }),
          revealed: !crossword.blocks[row][column] && game.isRevealed({ row, column }),
        }"
        :data-cursor="isCursor(row, column) ? 'true' : undefined"
        @click="game.selectCell({ row, column })"
      >
        <span
          v-if="mysteryNumber(row, column) !== undefined"
          class="number"
        >
          {{ mysteryNumber(row, column) }}
        </span>

        <template v-if="!crossword.blocks[row][column] && game.letters.value[row][column] !== EMPTY">
          {{ game.letters.value[row][column] }}
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
/*
  One CSS grid: a label column and a label row of 0.8 cell,
  then the cells, separated by 1 px lines.
*/
.grid {
  --label: calc(var(--cell) * 0.8);

  display: grid;
  grid-template-columns: var(--label) repeat(var(--columns), var(--cell));
  grid-auto-rows: var(--cell);
  grid-template-rows: var(--label);
  gap: 1px;

  width: max-content;
  margin: 0 auto;

  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.corner,
.label {
  display: flex;
  align-items: center;
  justify-content: center;

  color: var(--text-soft);
  font-size: calc(var(--cell) * 0.42);
  font-weight: 600;
}

/* Up to four characters (VIII, XIII) in the 0.8 cell of the label column. */
.label.roman {
  font-size: calc(var(--cell) * 0.3);
  letter-spacing: -0.04em;
}

.cell {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  outline: 1px solid var(--grid-line);

  background: var(--grid-cell);
  color: var(--grid-letter);

  font-family: var(--letter-family);
  font-size: calc(var(--cell) * var(--letter-size));
  font-weight: var(--letter-weight);
  line-height: 1;

  cursor: pointer;
}

.cell.block {
  background: var(--grid-block);

  cursor: default;
}

.cell.mystery {
  background: var(--grid-mystery);
}

.cell.word {
  background: var(--grid-word);
}

/*
  Wrong letter, three styles: coloured letter; light cell
  (above the word highlight, the cursor stays visible on it);
  cell crossed by a diagonal line, letter unchanged.
*/
.errors-text .cell.wrong,
.errors-fill .cell.wrong {
  color: var(--wrong);
}

.errors-fill .cell.wrong {
  background-color: var(--wrong-bg);
}

.errors-strike .cell.wrong {
  background-image:
    linear-gradient(
      to top right,
      transparent calc(50% - 1.5px),
      var(--wrong) calc(50% - 1.5px),
      var(--wrong) calc(50% + 1.5px),
      transparent calc(50% + 1.5px)
    );
}

/* Above the light cell of a wrong letter. */
.grid .cell.cursor {
  background-color: var(--grid-cursor);
}

.cell.revealed {
  color: var(--grid-revealed);
}

/* Revealed: a small triangle in the top right corner. */
.cell.revealed::after {
  content: "";

  position: absolute;
  top: 0;
  right: 0;

  border-top: calc(var(--cell) * 0.28) solid var(--grid-revealed);
  border-left: calc(var(--cell) * 0.28) solid transparent;
}

.number {
  position: absolute;
  top: 1px;
  left: 2px;

  color: var(--text-soft);
  font-size: calc(var(--cell) * 0.28);
  font-weight: 500;
}
</style>
