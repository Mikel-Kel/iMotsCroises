<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
  shallowRef,
} from "vue";

import { log } from "@/core/utils/logger";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

import PuzzleBoard from "@/features/crosswords/components/PuzzleBoard.vue";

import { crosswordIndex } from "@/features/crosswords/services/crosswordIndexData";

import { player } from "@/features/crosswords/services/player";

import {
  cachedPuzzle,
  fetchPuzzle,
  PuzzleMissingError,
} from "@/features/crosswords/services/puzzleData";

/* =========================
   Opened puzzle

   Shows the copy kept on the device at once, then reads the
   puzzle from the store (republished by the Mac in the
   meantime, or opened for the first time). Offline without a
   copy, or puzzle no longer published: a message.
========================= */

const props =
  defineProps<{
    id: string;
  }>();

const crossword =
  shallowRef<Crossword | null>(cachedPuzzle(props.id));

/* From the index: true from the day after the issue, once the Mac has published the solution. */
const solutionAvailable =
  computed(() =>
    crosswordIndex.value?.puzzles.find(entry => entry.id === props.id)?.solutionAvailable ?? false
  );

const loading =
  ref(true);

const failure =
  ref("");

onMounted(async () => {
  try {
    const fresh =
      await fetchPuzzle(props.id);

    if (fresh) {
      crossword.value = fresh;
    }

  } catch (err) {
    log.warn("[Crosswords] puzzle not read", err);

    failure.value =
      err instanceof PuzzleMissingError
        ? "Cette grille n'est plus publiée."
        : `Grille non lue : ${err instanceof Error ? err.message : String(err)}`;

  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <PuzzleBoard
    v-if="crossword && player"
    :key="`${crossword.id}:${crossword.solutionHash}:${player}`"
    :crossword="crossword"
    :player="player"
    :solution-available="solutionAvailable"
  />

  <p
    v-else-if="crossword"
    class="state"
  >
    Connecte-toi une fois aux services de la maison pour jouer sur cet appareil.
  </p>

  <p
    v-else-if="loading"
    class="state"
  >
    Chargement…
  </p>

  <p
    v-else
    class="state"
  >
    {{ failure || "Grille pas encore lue sur cet appareil : connecte-toi pour l'ouvrir." }}
  </p>
</template>

<style scoped>
.state {
  margin: 0;
  padding: 2rem var(--gutter);

  color: var(--text-soft);
  text-align: center;
}
</style>
