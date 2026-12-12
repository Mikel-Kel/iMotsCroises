<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";

import type { CrosswordEntry } from "@/features/crosswords/contracts/crosswordIndex";

import {
  dayTitle,
  zurichToday,
} from "@/features/crosswords/format";

import {
  crosswordIndex,
  indexLoading,
  indexMissing,
} from "@/features/crosswords/services/crosswordIndexData";

import {
  progressStatus,
  type ProgressStatus,
} from "@/features/crosswords/services/letterStore";

import {
  openedPuzzleId,
  openPuzzle,
} from "@/features/crosswords/services/navigation";

import { player } from "@/features/crosswords/services/player";

import { progressPulled } from "@/features/crosswords/services/progressPull";

/* =========================
   List of the crosswords

   Puzzles of games/crosswords/index.json, in the order of the
   Mac (most recent first): issue date, size, and when the
   solution can be read (docs/games-contract.md §4.7: never on
   the issue day, Zurich time). Touching a puzzle opens it.

   One line of state per puzzle, from the copy of the device
   (letterStore.ts), brought up to date with the other devices
   of the player on each read of the index (progressPull.ts):
   « Terminée sans erreur » in grey, « Terminée » (filled, not
   right) in black, « En cours », otherwise the solution text;
   these two in red on the issue day, in green when the
   solution is available. Read again when a puzzle is closed,
   when the app comes back to the foreground and when a copy
   of another device is kept.
========================= */

/* Refreshed when the app comes back to the foreground. */
const today =
  ref(zurichToday());

/* Bumped to read the states again. */
const statesRead =
  ref(0);

function updateToday() {
  if (document.visibilityState === "visible") {
    today.value = zurichToday();
    statesRead.value += 1;
  }
}

watch(openedPuzzleId, id => {
  if (!id) {
    statesRead.value += 1;
  }
});

onMounted(() => document.addEventListener("visibilitychange", updateToday));

onBeforeUnmount(() => document.removeEventListener("visibilitychange", updateToday));

function solutionText(
  entry: CrosswordEntry
): string {
  if (entry.solutionAvailable) {
    return "Solution disponible";
  }

  return entry.date >= today.value
    ? "Solution demain"
    : "Solution bientôt";
}

const puzzles =
  computed(() => crosswordIndex.value?.puzzles ?? []);

const states =
  computed(() => {
    void statesRead.value;
    void progressPulled.value;

    const current =
      player.value;

    return new Map<string, ProgressStatus>(
      puzzles.value.map(entry => [entry.id, current ? progressStatus(current, entry.id) : "new"])
    );
  });

function stateText(
  entry: CrosswordEntry
): string {
  switch (states.value.get(entry.id)) {
    case "solved":
      return "Terminée sans erreur";
    case "filled":
      return "Terminée";
    case "started":
      return "En cours";
    default:
      return solutionText(entry);
  }
}

function stateTone(
  entry: CrosswordEntry
): string {
  const state =
    states.value.get(entry.id);

  if (state === "solved") {
    return "solved";
  }

  if (state === "filled") {
    return "filled";
  }

  if (entry.date >= today.value) {
    return "today";
  }

  return entry.solutionAvailable ? "available" : "";
}
</script>

<template>
  <main class="crosswords">
    <ul
      v-if="puzzles.length"
      class="list"
    >
      <li
        v-for="entry in puzzles"
        :key="entry.id"
      >
        <button
          type="button"
          class="row"
          @click="openPuzzle(entry.id)"
        >
          <div class="day">
            {{ dayTitle(entry.date, today) }}
          </div>

          <div class="details">
            <span>{{ entry.width }} × {{ entry.height }}</span>

            <span
              class="solution"
              :class="stateTone(entry)"
            >
              {{ stateText(entry) }}
            </span>
          </div>
        </button>
      </li>
    </ul>

    <p
      v-else-if="indexLoading && !crosswordIndex"
      class="state"
    >
      Chargement…
    </p>

    <p
      v-else-if="crosswordIndex || indexMissing"
      class="state"
    >
      Aucune grille publiée pour l'instant.
    </p>
  </main>
</template>

<style scoped>
.crosswords {
  flex: 1;
  min-height: 0;

  overflow-y: auto;
  -webkit-overflow-scrolling: touch;

  padding: var(--gutter) var(--gutter) calc(var(--safe-bottom) + var(--gutter));
}

.list {
  max-width: 640px;
  margin: 0 auto;
  padding: 0;

  list-style: none;

  border: 1px solid var(--border);
  border-radius: 14px;

  background: var(--surface);

  overflow: hidden;
}

.row {
  display: block;

  width: 100%;
  padding: 12px var(--gutter);

  border: none;

  background: transparent;
  color: var(--text);

  text-align: left;

  cursor: pointer;
}

.row:active {
  background: var(--surface-soft);
}

li + li {
  border-top: 1px solid var(--border);
}

.day {
  font-weight: 600;
}

.details {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

.solution.available {
  color: var(--positive);
}

.solution.today {
  color: var(--negative);
}

.solution.filled {
  color: var(--text);
}

.solution.solved {
  color: var(--text-muted);
}

.state {
  margin: 0;
  padding: 2rem 0;

  color: var(--text-soft);
  text-align: center;
}
</style>
