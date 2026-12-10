<script setup lang="ts">
import {
  onMounted,
  ref,
} from "vue";

/* =========================
   « Réglages »

   Full-screen sheet, opened by ⚙︎ of the header; the settings
   of each game come in the slot (App.vue), one section per
   game. Keys typed here stay here (the game screen listens to
   the whole window); Escape closes the sheet.
========================= */

const emit =
  defineEmits<{
    close: [];
  }>();

const closeButton =
  ref<HTMLButtonElement | null>(null);

function onKeydown(
  event: KeyboardEvent
) {
  if (event.key === "Escape") {
    emit("close");
  }
}

onMounted(() => {
  closeButton.value?.focus();
});
</script>

<template>
  <div
    class="sheet"
    role="dialog"
    aria-modal="true"
    aria-label="Réglages"
    @keydown.stop="onKeydown"
  >
    <div class="sheet-header">
      <h2>Réglages</h2>

      <button
        ref="closeButton"
        type="button"
        class="button"
        @click="emit('close')"
      >
        Fermer
      </button>
    </div>

    <div class="sheet-body">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.sheet {
  position: fixed;
  inset: 0;
  z-index: 3000;

  display: flex;
  flex-direction: column;

  padding-top: var(--safe-top);

  background: var(--bg);
}

.sheet-header {
  flex: none;

  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 10px var(--gutter);

  border-bottom: 1px solid var(--border);

  background: var(--surface);
}

.sheet-header h2 {
  margin: 0;

  font-size: var(--font-size-lg);
}

.sheet-body {
  flex: 1;
  min-height: 0;

  display: flex;
  flex-direction: column;
  gap: 24px;

  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 20px var(--gutter) calc(var(--safe-bottom) + 20px);

  overflow-y: auto;
}
</style>
