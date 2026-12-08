import { ref } from "vue";

/* =========================
   Screen of the crosswords

   The list, or the puzzle opened from it (« ‹ Grilles » in
   the header of App.vue brings back to the list).
========================= */

export const openedPuzzleId =
  ref<string | null>(null);

export function openPuzzle(
  id: string
) {
  openedPuzzleId.value = id;
}

export function closePuzzle() {
  openedPuzzleId.value = null;
}
