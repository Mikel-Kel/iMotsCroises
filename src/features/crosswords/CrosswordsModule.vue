<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";

import type { CrosswordEntry } from "@/features/crosswords/contracts/crosswordIndex";

import {
  crosswordIndex,
  indexLoading,
  indexMissing,
} from "@/features/crosswords/services/crosswordIndexData";

/* =========================
   List of the crosswords

   Puzzles of games/crosswords/index.json, in the order of the
   Mac (most recent first): issue date, size, and when the
   solution can be read (docs/games-contract.md §4.7: never on
   the issue day, Zurich time). Opening a puzzle comes with the
   game screen.
========================= */

const ZURICH = "Europe/Zurich";

/* AAAA-MM-JJ of today in Zurich, refreshed when the app comes back to the foreground. */
function zurichToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZURICH }).format(new Date());
}

const today =
  ref(zurichToday());

function updateToday() {
  if (document.visibilityState === "visible") {
    today.value = zurichToday();
  }
}

onMounted(() => document.addEventListener("visibilitychange", updateToday));

onBeforeUnmount(() => document.removeEventListener("visibilitychange", updateToday));

const dayFormat =
  new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const dayYearFormat =
  new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/* « Jeudi 3 décembre », with the year when it is not the current one. */
function dayTitle(
  date: string
): string {
  const [year, month, day] =
    date.split("-").map(Number);

  const format =
    date.slice(0, 4) === today.value.slice(0, 4)
      ? dayFormat
      : dayYearFormat;

  const text =
    format.format(new Date(Date.UTC(year, month - 1, day)));

  return text.charAt(0).toUpperCase() + text.slice(1);
}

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
        class="row"
      >
        <div class="day">
          {{ dayTitle(entry.date) }}
        </div>

        <div class="details">
          <span>{{ entry.width }} × {{ entry.height }}</span>

          <span
            class="solution"
            :class="{ available: entry.solutionAvailable }"
          >
            {{ solutionText(entry) }}
          </span>
        </div>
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
  padding: 12px var(--gutter);
}

.row + .row {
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

.state {
  margin: 0;
  padding: 2rem 0;

  color: var(--text-soft);
  text-align: center;
}
</style>
