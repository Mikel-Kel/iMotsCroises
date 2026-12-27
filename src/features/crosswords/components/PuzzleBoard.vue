<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

import { log } from "@/core/utils/logger";

import {
  useCrosswordGame,
  type HelpAction,
  type HelpScope,
} from "@/features/crosswords/model/useCrosswordGame";

import { lineLabel } from "@/features/crosswords/model/words";

import {
  cellShare,
  crosswordSettings,
} from "@/features/crosswords/services/settings";

import {
  loadSolution,
  SolutionMissingError,
} from "@/features/crosswords/services/solutionData";

import ClueList from "./ClueList.vue";
import CrosswordGrid from "./CrosswordGrid.vue";
import HelpMenu from "./HelpMenu.vue";
import LetterKeyboard from "./LetterKeyboard.vue";
import MysteryWord from "./MysteryWord.vue";

/* =========================
   Game screen

   Wide screen (iPad in landscape, Mac): the grid, and all the
   clues on the right. Narrow screen (iPhone, iPad in
   portrait): the grid, the clue of the current word (touch it
   for all the clues), ‹ › for the previous and next word.
   Touch screens get the keyboard of the app; a physical
   keyboard works everywhere: letters, ⌫, arrows, Tab (next
   word, with Shift the previous one), Enter (next word),
   space (direction).

   The grid fits the screen (less with a small letter size,
   « Réglages »); when its cells are smaller than
   30 px, the magnifier enlarges them and the grid scrolls to
   keep the cursor in view. Its size never depends on the
   texts: the clue bar has a fixed height (two lines of clue,
   the whole clue in « Définitions »), and the messages float
   above the grid (a touch hides them).

   Mystery word on (« Réglages »): its boxes fill as the grid
   is filled (MysteryWord.vue), in a row under the grid on a
   narrow screen, in a column beside the grid on a wide one
   (the height is then the scarce side), taken from the room
   of the grid.

   💡 (clue bar, or top of the clues panel): verify the cell,
   the word or the grid, reveal the cell or the word, from the
   day after the issue (solutionAvailable); the day of the
   issue, verify the word or the grid by word hashes when
   « Vérifier le jour même » is on. The solution is
   read at the first action (solutionData.ts); the outcome
   shows above the grid until the cursor moves.
========================= */

const props =
  defineProps<{
    crossword: Crossword;
    player: string;
    solutionAvailable: boolean;
  }>();

const WIDE_MIN_WIDTH = 900;
const CLUES_PANEL_WIDTH = 360;
const ZOOM_THRESHOLD = 30;
const ZOOMED_CELL = 34;
const MIN_CELL = 12;
const MYSTERY_GAP = 3;
const MYSTERY_MARGIN = 12;

const game =
  useCrosswordGame(props.crossword, props.player);

const touchScreen =
  window.matchMedia("(pointer: coarse)").matches;

const root =
  ref<HTMLElement | null>(null);

const gridArea =
  ref<HTMLElement | null>(null);

const rootWidth =
  ref(0);

const area =
  ref({ width: 0, height: 0 });

const zoomed =
  ref(false);

const cluesOpen =
  ref(false);

const helpOpen =
  ref(false);

const helpBusy =
  ref(false);

const notice =
  ref<{ tone: "positive" | "warning" | "negative"; text: string } | null>(null);

const resultText =
  computed(() => {
    if (game.result.value === "wrong") {
      return "Grille remplie, mais pas encore juste.";
    }

    if (game.result.value === "filled") {
      return "Grille remplie.";
    }

    const count =
      game.revealedCount.value;

    return count === 0
      ? "Bravo, la grille est juste !"
      : `Grille complète, avec ${count} ${count === 1 ? "case révélée" : "cases révélées"}.`;
  });

/* Final message hidden by a touch, shown again when it changes. */
const resultHidden =
  ref(false);

watch(resultText, () => {
  resultHidden.value = false;
});

function checkText(
  checked: number,
  wrong: number
): string {
  if (checked === 0) {
    return "Aucune lettre à vérifier.";
  }

  if (wrong === 0) {
    return checked === 1 ? "La lettre est juste." : "Toutes les lettres sont justes.";
  }

  return wrong === 1 ? "1 lettre fausse, marquée." : `${wrong} lettres fausses, marquées.`;
}

function checkWordsText(
  checked: number,
  wrong: number
): string {
  if (checked === 0) {
    return "Aucun mot complet à vérifier.";
  }

  if (wrong === 0) {
    return checked === 1 ? "Le mot est juste." : "Tous les mots complets sont justes.";
  }

  return wrong === 1 ? "1 mot faux, marqué." : `${wrong} mots faux, marqués.`;
}

/* « Vérifier » the word or the grid the day of the issue (word hashes, « Réglages »). */
const sameDay =
  computed(() => crosswordSettings.value.sameDayCheck && props.crossword.wordHashes !== null);

async function help(
  action: HelpAction,
  scope: HelpScope
) {
  helpBusy.value = true;
  notice.value = null;

  try {
    if (!props.solutionAvailable && action === "check" && scope !== "cell" && props.crossword.wordHashes) {
      const { checked, wrong } =
        await game.checkWords(scope, props.crossword.wordHashes);

      notice.value = {
        tone: wrong === 0 ? "positive" : "negative",
        text: checkWordsText(checked, wrong),
      };
      return;
    }

    const solution =
      await loadSolution(props.crossword);

    if (!solution) {
      notice.value = {
        tone: "warning",
        text: "Hors ligne : la solution n'a pas encore été lue sur cet appareil.",
      };
      return;
    }

    if (action === "check") {
      const { checked, wrong } =
        game.check(scope, solution.rows);

      notice.value = {
        tone: wrong === 0 ? "positive" : "negative",
        text: checkText(checked, wrong),
      };
    } else {
      game.reveal(scope, solution.rows);
    }

  } catch (err) {
    log.warn("[Crosswords] solution not read", err);

    notice.value = {
      tone: "negative",
      text:
        err instanceof SolutionMissingError
          ? "La solution n'est pas encore publiée."
          : `Solution non lue : ${err instanceof Error ? err.message : String(err)}`,
    };

  } finally {
    helpBusy.value = false;
  }
}

watch(game.cursor, () => {
  notice.value = null;
});

const wide =
  computed(() => rootWidth.value >= WIDE_MIN_WIDTH);

const showMystery =
  computed(() => crosswordSettings.value.mysteryWord && props.crossword.mysteryCells.length > 0);

/*
  Size of a box of the mystery word: at most a zoomed cell, its
  boxes fitting the width of the screen (narrow) or the height
  of the grid area (wide).
*/
const mysteryCell =
  computed(() => {
    const count =
      props.crossword.mysteryCells.length;

    if (!showMystery.value) {
      return 0;
    }

    const room =
      wide.value
        ? area.value.height - 2 * MYSTERY_MARGIN
        : rootWidth.value - 2 * MYSTERY_MARGIN;

    return Math.max(MIN_CELL, Math.min(ZOOMED_CELL, Math.floor((room - (count - 1) * MYSTERY_GAP) / count)));
  });

/*
  Size of a cell for the grid to fit: label row and column of
  0.8 cell, 1 px lines between the cells; on a wide screen,
  beside the column of the mystery word.
*/
const fitCell =
  computed(() => {
    const { height } = area.value;
    const { width: columns, height: rows } = props.crossword;

    const width =
      area.value.width - (wide.value && showMystery.value ? mysteryCell.value + MYSTERY_MARGIN : 0);

    const size =
      Math.min(
        (width - columns - 1) / (columns + 0.8),
        (height - rows - 1) / (rows + 0.8)
      );

    return Math.max(MIN_CELL, Math.floor(size));
  });

const canZoom =
  computed(() => fitCell.value < ZOOM_THRESHOLD);

/* The letter size of « Réglages » shrinks the cells (cellShare). */
const cellSize =
  computed(() =>
    zoomed.value && canZoom.value
      ? ZOOMED_CELL
      : Math.max(MIN_CELL, Math.floor(fitCell.value * cellShare(crosswordSettings.value)))
  );

const clueLabel =
  computed(() => {
    const word =
      game.currentWord.value;

    if (!word) {
      return "";
    }

    const arrow =
      word.direction === "across" ? "→" : "↓";

    return `${arrow} ${lineLabel(word.direction, word.line, game.rowLabels)} · ${word.rank + 1}/${word.lineCount}`;
  });

const clueText =
  computed(() => {
    const word =
      game.currentWord.value;

    return word
      ? word.clue ?? "(définition absente)"
      : "";
  });

function scrollToCursor() {
  if (zoomed.value && canZoom.value) {
    gridArea.value
      ?.querySelector("[data-cursor]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

watch(
  [game.cursor, zoomed],

  async () => {
    await nextTick();
    scrollToCursor();
  }
);

function onKeydown(
  event: KeyboardEvent
) {
  if (cluesOpen.value || helpOpen.value || event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  const key =
    event.key;

  if (/^[a-zA-Z]$/.test(key)) {
    game.input(key);
  } else if (key === "Backspace" || key === "Delete") {
    game.erase();
  } else if (key === "ArrowLeft") {
    game.move(0, -1);
  } else if (key === "ArrowRight") {
    game.move(0, 1);
  } else if (key === "ArrowUp") {
    game.move(-1, 0);
  } else if (key === "ArrowDown") {
    game.move(1, 0);
  } else if (key === "Tab") {
    game.stepWord(event.shiftKey ? -1 : 1);
  } else if (key === "Enter") {
    game.stepWord(1);
  } else if (key === " ") {
    game.toggleDirection();
  } else {
    return;
  }

  event.preventDefault();
}

let observer: ResizeObserver | null = null;

onMounted(() => {
  observer =
    new ResizeObserver(() => {
      rootWidth.value = root.value?.clientWidth ?? 0;

      /* The grid area of a wide screen also leaves room for the clues panel. */
      area.value = {
        width: gridArea.value?.clientWidth ?? 0,
        height: gridArea.value?.clientHeight ?? 0,
      };
    });

  if (root.value) {
    observer.observe(root.value);
  }

  if (gridArea.value) {
    observer.observe(gridArea.value);
  }

  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <div
    ref="root"
    class="board"
    :class="{ wide }"
    :style="{ '--clues-width': `${CLUES_PANEL_WIDTH}px` }"
  >
    <div class="play">
      <div class="grid-frame">
        <div
          ref="gridArea"
          class="grid-area"
          :class="{ zoomed: zoomed && canZoom }"
        >
          <div class="grid-row">
            <CrosswordGrid
              :crossword="crossword"
              :game="game"
              :cell-size="cellSize"
            />

            <MysteryWord
              v-if="showMystery && wide"
              :crossword="crossword"
              :game="game"
              :cell-size="mysteryCell"
              vertical
            />
          </div>
        </div>

        <MysteryWord
          v-if="showMystery && !wide"
          class="mystery-row"
          :crossword="crossword"
          :game="game"
          :cell-size="mysteryCell"
          :vertical="false"
        />

        <div
          v-if="(game.result.value && !resultHidden) || notice"
          class="messages"
        >
          <p
            v-if="game.result.value && !resultHidden"
            class="message result"
            :class="game.result.value"
            role="status"
            @click="resultHidden = true"
          >
            {{ resultText }}
          </p>

          <p
            v-if="notice"
            class="message"
            :class="notice.tone"
            role="status"
            @click="notice = null"
          >
            {{ notice.text }}
          </p>
        </div>
      </div>

      <div
        v-if="!wide"
        class="clue-bar"
      >
        <button
          v-if="canZoom"
          type="button"
          class="bar-button"
          :class="{ active: zoomed }"
          :aria-label="zoomed ? 'Grille entière' : 'Agrandir la grille'"
          @click="zoomed = !zoomed"
        >
          🔍
        </button>

        <button
          type="button"
          class="bar-button"
          aria-label="Mot précédent"
          @click="game.stepWord(-1)"
        >
          ‹
        </button>

        <button
          type="button"
          class="clue-text"
          @click="cluesOpen = true"
        >
          <span class="clue-label">{{ clueLabel }}</span>
          <span class="clue-body">{{ clueText }}</span>
        </button>

        <button
          type="button"
          class="bar-button"
          aria-label="Mot suivant"
          @click="game.stepWord(1)"
        >
          ›
        </button>

        <HelpMenu
          v-model:open="helpOpen"
          :available="solutionAvailable"
          :same-day="sameDay"
          :busy="helpBusy"
          placement="above"
          @action="help"
        />
      </div>

      <LetterKeyboard
        v-if="touchScreen"
        :navigation="wide"
        @input="game.input"
        @erase="game.erase"
        @toggle="game.toggleDirection"
        @step="game.stepWord"
      />
    </div>

    <aside
      v-if="wide"
      class="clues-panel"
    >
      <div class="panel-bar">
        <HelpMenu
          v-model:open="helpOpen"
          :available="solutionAvailable"
          :same-day="sameDay"
          :busy="helpBusy"
          placement="below"
          @action="help"
        />
      </div>

      <ClueList
        :game="game"
        :warnings="crossword.warnings"
      />
    </aside>

    <div
      v-if="cluesOpen && !wide"
      class="sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Définitions"
    >
      <div class="sheet-header">
        <h2>Définitions</h2>

        <button
          type="button"
          class="button"
          @click="cluesOpen = false"
        >
          Fermer
        </button>
      </div>

      <div class="sheet-body">
        <ClueList
          :game="game"
          :warnings="crossword.warnings"
          @select="cluesOpen = false"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.board {
  flex: 1;
  min-height: 0;

  display: flex;
}

.play {
  flex: 1;
  min-width: 0;

  display: flex;
  flex-direction: column;
}

/* Grid and the messages floating above it. */
.grid-frame {
  position: relative;

  flex: 1;
  min-height: 0;

  display: flex;
  flex-direction: column;
}

.messages {
  position: absolute;
  top: 8px;
  left: 50%;
  z-index: 1;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;

  width: max-content;
  max-width: calc(100% - 2 * var(--gutter));

  transform: translateX(-50%);
}

.message {
  margin: 0;
  padding: 6px 14px;

  border: 1px solid var(--border);
  border-radius: 999px;

  background: var(--surface);
  box-shadow: var(--shadow-lg);

  font-size: var(--font-size-sm);
  text-align: center;

  cursor: pointer;
}

.message.result {
  font-weight: 600;
}

.message.correct,
.message.positive {
  color: var(--positive);
}

.message.wrong,
.message.warning {
  color: var(--warning);
}

.message.negative {
  color: var(--negative);
}

.grid-area {
  flex: 1;
  min-height: 0;

  display: flex;
  align-items: center;

  padding: 8px;

  overflow: hidden;
}

/* The grid, and on a wide screen the column of the mystery word beside it. */
.grid-row {
  display: flex;
  align-items: center;
  gap: 12px;

  margin: auto;
}

.mystery-row {
  flex: none;

  padding: 0 12px 8px;
}

/* Enlarged grid: scrolls in both directions. */
.grid-area.zoomed {
  align-items: flex-start;

  overflow: auto;
  -webkit-overflow-scrolling: touch;
}

.clue-bar {
  flex: none;

  display: flex;
  align-items: stretch;
  gap: 4px;

  /* Fixed: the grid keeps its size whatever the length of the clue. */
  height: 72px;
  padding: 4px;

  border-top: 1px solid var(--border);

  background: var(--surface);
}

.bar-button {
  flex: none;

  width: 40px;

  border: none;
  border-radius: 8px;

  background: transparent;
  color: var(--primary);

  font-size: 1.5rem;

  cursor: pointer;
}

.bar-button.active {
  background: var(--primary-soft);
}

.clue-text {
  flex: 1;
  min-width: 0;

  padding: 4px 8px;

  border: none;
  border-radius: 8px;

  background: var(--grid-word);
  color: var(--text);

  font-size: var(--font-size-md);
  line-height: 1.3;
  text-align: left;

  overflow: hidden;

  cursor: pointer;
}

/* Two lines at most, the end replaced by « … ». */
.clue-body {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;

  overflow: hidden;
}

.clue-label {
  display: block;

  color: var(--text-soft);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

/* 💡 stays on top of the clues. */
.panel-bar {
  position: sticky;
  top: 0;
  z-index: 1;

  display: flex;
  align-items: center;
  justify-content: flex-end;

  padding: 6px var(--gutter);

  border-bottom: 1px solid var(--border);

  background: var(--surface);
}

.clues-panel {
  flex: none;

  width: var(--clues-width);

  border-left: 1px solid var(--border);

  background: var(--surface);

  overflow-y: auto;
}

.sheet {
  position: fixed;
  inset: 0;
  z-index: 2000;

  display: flex;
  flex-direction: column;

  padding-top: var(--safe-top);

  background: var(--surface);
}

.sheet-header {
  flex: none;

  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 10px var(--gutter);

  border-bottom: 1px solid var(--border);
}

.sheet-header h2 {
  margin: 0;

  font-size: var(--font-size-lg);
}

.sheet-body {
  flex: 1;
  min-height: 0;

  padding-bottom: var(--safe-bottom);

  overflow-y: auto;
}
</style>
