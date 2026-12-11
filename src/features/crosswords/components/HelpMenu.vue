<script setup lang="ts">
import { ref } from "vue";

import type {
  HelpAction,
  HelpScope,
} from "@/features/crosswords/model/useCrosswordGame";

/* =========================
   Help (💡)

   A bulb opening a small drop-down menu: verify the cell, the
   word or the grid, reveal the cell or the word. From the day
   after the issue (solutionAvailable, docs/games-contract.md
   §4.7); the day of the issue, only verifying the word or the
   grid, when « Vérifier le jour même » is on and the puzzle
   has word hashes (sameDay). Other entries are disabled and
   the menu says why. The menu opens above the
   bulb (clue bar, at the bottom of the screen) or below it
   (top of the clues panel); a touch outside closes it.
========================= */

const props =
  defineProps<{
    available: boolean;
    sameDay: boolean;
    busy: boolean;
    placement: "above" | "below";
  }>();

const emit =
  defineEmits<{
    action: [action: HelpAction, scope: HelpScope];
  }>();

/* Open state, read by the parent to leave the keyboard alone. */
const open =
  defineModel<boolean>("open", { default: false });

const ENTRIES: { action: HelpAction; scope: HelpScope; label: string }[][] = [
  [
    { action: "check", scope: "cell", label: "Vérifier la case" },
    { action: "check", scope: "word", label: "Vérifier le mot" },
    { action: "check", scope: "grid", label: "Vérifier la grille" },
  ],
  [
    { action: "reveal", scope: "cell", label: "Révéler la case" },
    { action: "reveal", scope: "word", label: "Révéler le mot" },
  ],
];

const menuId =
  `help-menu-${Math.random().toString(36).slice(2)}`;

const lastFocus =
  ref<HTMLElement | null>(null);

function toggle(
  event: MouseEvent
) {
  lastFocus.value = event.currentTarget as HTMLElement;
  open.value = !open.value;
}

/* Verifying the word or the grid works the day of the issue with sameDay. */
function enabled(
  action: HelpAction,
  scope: HelpScope
): boolean {
  return props.available || (props.sameDay && action === "check" && scope !== "cell");
}

function choose(
  action: HelpAction,
  scope: HelpScope
) {
  open.value = false;
  emit("action", action, scope);
}

function onKeydown(
  event: KeyboardEvent
) {
  if (event.key === "Escape") {
    open.value = false;
    lastFocus.value?.focus();
  }
}
</script>

<template>
  <div
    class="help"
    @keydown="onKeydown"
  >
    <button
      type="button"
      class="bulb"
      :class="{ active: open }"
      aria-label="Aide"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      :disabled="props.busy"
      @click="toggle"
    >
      💡
    </button>

    <div
      v-if="open"
      class="backdrop"
      @click="open = false"
    />

    <div
      v-if="open"
      :id="menuId"
      class="menu"
      :class="placement"
      role="menu"
    >
      <p
        v-if="!available"
        class="note"
      >
        {{ sameDay ? "Vérifier la case et révéler : dès demain." : "Possible dès demain, une fois la solution publiée." }}
      </p>

      <div
        v-for="(group, index) in ENTRIES"
        :key="index"
        class="group"
      >
        <button
          v-for="entry in group"
          :key="`${entry.action}-${entry.scope}`"
          type="button"
          class="entry"
          role="menuitem"
          :disabled="!enabled(entry.action, entry.scope) || busy"
          @click="choose(entry.action, entry.scope)"
        >
          {{ entry.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.help {
  position: relative;

  display: flex;
}

.bulb {
  flex: none;

  width: 40px;
  min-height: 40px;

  border: none;
  border-radius: 8px;

  background: transparent;

  font-size: 1.4rem;

  cursor: pointer;
}

.bulb.active {
  background: var(--primary-soft);
}

.bulb:disabled {
  opacity: 0.5;
  cursor: default;
}

/* Transparent: catches the touch outside the menu. */
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 1999;
}

.menu {
  position: absolute;
  right: 0;
  z-index: 2000;

  width: max-content;
  min-width: 200px;
  max-width: calc(100vw - 2 * var(--gutter));
  padding: 4px 0;

  border: 1px solid var(--border);
  border-radius: 12px;

  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.menu.above {
  bottom: calc(100% + 6px);
}

.menu.below {
  top: calc(100% + 6px);
}

.note {
  margin: 0;
  padding: 6px 14px;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

.group + .group {
  border-top: 1px solid var(--border);
}

.entry {
  display: block;

  width: 100%;
  padding: 10px 14px;

  border: none;

  background: transparent;
  color: var(--text);

  font-size: var(--font-size-md);
  text-align: left;

  cursor: pointer;
}

.entry:disabled {
  color: var(--text-soft);
  cursor: default;
}

.entry:not(:disabled):hover {
  background: var(--primary-soft);
}
</style>
