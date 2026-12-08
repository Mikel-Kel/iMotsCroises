<script setup lang="ts">
import { openedPuzzleId } from "@/features/crosswords/services/navigation";

import PuzzleGame from "@/features/crosswords/views/PuzzleGame.vue";
import PuzzleList from "@/features/crosswords/views/PuzzleList.vue";

/* =========================
   Crosswords

   The list, or the opened puzzle. The list stays mounted
   while a puzzle is played, to come back to it where it was.
========================= */
</script>

<template>
  <PuzzleList v-show="!openedPuzzleId" />

  <PuzzleGame
    v-if="openedPuzzleId"
    :id="openedPuzzleId"
    :key="openedPuzzleId"
  />
</template>
