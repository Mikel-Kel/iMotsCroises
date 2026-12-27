<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
  watch,
} from "vue";

import type { CrosswordGame } from "@/features/crosswords/model/useCrosswordGame";

import {
  lineLabel,
  type Direction,
  type Word,
} from "@/features/crosswords/model/words";

/* =========================
   All the clues

   « Horizontalement » by row, « Verticalement » by column, in
   the order of the newspaper. The clue of the current word is
   highlighted and kept in view; touching a clue selects its
   word. The warnings of the Mac (missing clues) come first.
========================= */

const props =
  defineProps<{
    game: CrosswordGame;
    warnings: string[];
  }>();

const emit =
  defineEmits<{
    select: [word: Word];
  }>();

interface Line {
  key: string;
  label: string;
  words: Word[];
}

function linesOf(
  direction: Direction
): Line[] {
  const lines =
    new Map<number, Word[]>();

  for (const word of props.game.words) {
    if (word.direction === direction) {
      lines.set(word.line, [...(lines.get(word.line) ?? []), word]);
    }
  }

  return [...lines.entries()].map(([line, words]) => ({
    key: `${direction}-${line}`,
    label: lineLabel(direction, line, props.game.rowLabels),
    words,
  }));
}

const sections =
  computed(() => [
    { title: "Horizontalement", lines: linesOf("across") },
    { title: "Verticalement", lines: linesOf("down") },
  ]);

/* The clue ended by a full stop, as in the newspaper. */
function clueText(
  word: Word
): string {
  if (!word.clue) {
    return "(définition absente)";
  }

  return /[.!?…]$/.test(word.clue)
    ? word.clue
    : `${word.clue}.`;
}

const root =
  ref<HTMLElement | null>(null);

function select(
  word: Word
) {
  props.game.selectWord(word);
  emit("select", word);
}

watch(
  () => props.game.currentWord.value,

  async () => {
    await nextTick();
    root.value?.querySelector(".clue.current")?.scrollIntoView({ block: "nearest" });
  },

  {
    immediate: true,
  }
);
</script>

<template>
  <div
    ref="root"
    class="clues"
  >
    <p
      v-for="warning in warnings"
      :key="warning"
      class="warning"
    >
      {{ warning }}
    </p>

    <section
      v-for="section in sections"
      :key="section.title"
    >
      <h2>{{ section.title }}</h2>

      <p
        v-for="line in section.lines"
        :key="line.key"
        class="line"
      >
        <span class="line-label">{{ line.label }}</span>

        <button
          v-for="word in line.words"
          :key="word.rank"
          type="button"
          class="clue"
          :class="{ current: word === game.currentWord.value, missing: !word.clue }"
          @click="select(word)"
        >
          {{ clueText(word) }}
        </button>
      </p>
    </section>
  </div>
</template>

<style scoped>
.clues {
  padding: 0 var(--gutter) var(--gutter);
}

h2 {
  margin: 1rem 0 0.4rem;

  font-size: var(--font-size-md);
}

.warning {
  margin: 0.75rem 0 0;

  color: var(--warning);
  font-size: var(--font-size-sm);
}

.line {
  margin: 0 0 0.35rem;

  line-height: 1.5;
}

.line-label {
  display: inline-block;
  min-width: 1.6em;

  font-weight: 700;
}

/* Clues follow each other on the line, as in the newspaper. */
.clue {
  display: inline;
  margin: 0 0.15em 0 0;
  padding: 0 0.2em;

  /* Kept clear of the bar on top of the clues panel (PuzzleBoard.vue). */
  scroll-margin-top: 64px;

  border: none;
  border-radius: 4px;

  background: transparent;
  color: var(--text);

  font-size: inherit;
  text-align: left;

  cursor: pointer;
}

.clue.current {
  background: var(--grid-word);
}

.clue.missing {
  color: var(--text-muted);
  font-style: italic;
}
</style>
