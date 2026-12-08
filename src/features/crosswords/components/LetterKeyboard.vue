<script setup lang="ts">
/* =========================
   Letter keyboard of the app

   Swiss QWERTZ layout, letters A–Z only: no autocorrection,
   no accents, and the grid stays visible. Shown on touch
   screens (iPhone, iPad); a physical keyboard works as well.
   ⇄ switches the direction, ⌫ erases.
========================= */

const emit =
  defineEmits<{
    input: [letter: string];
    erase: [];
    toggle: [];
  }>();

const ROWS = [
  "QWERTZUIOP",
  "ASDFGHJKL",
  "YXCVBNM",
];
</script>

<template>
  <div
    class="keyboard"
    role="group"
    aria-label="Clavier"
  >
    <div
      v-for="(row, index) in ROWS"
      :key="row"
      class="row"
    >
      <button
        v-if="index === 2"
        type="button"
        class="key wide"
        aria-label="Changer de sens"
        @click="emit('toggle')"
      >
        ⇄
      </button>

      <button
        v-for="letter in row"
        :key="letter"
        type="button"
        class="key"
        @click="emit('input', letter)"
      >
        {{ letter }}
      </button>

      <button
        v-if="index === 2"
        type="button"
        class="key wide"
        aria-label="Effacer"
        @click="emit('erase')"
      >
        ⌫
      </button>
    </div>
  </div>
</template>

<style scoped>
.keyboard {
  display: flex;
  flex-direction: column;
  gap: 8px;

  padding: 8px 4px calc(var(--safe-bottom) + 8px);

  background: var(--surface-soft);

  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.row {
  display: flex;
  justify-content: center;
  gap: 5px;
}

/* Ten keys on the first row set the width of a key. */
.key {
  flex: 0 1 calc((100% - 45px) / 10);
  max-width: 64px;
  height: 44px;
  padding: 0;

  border: none;
  border-radius: 6px;

  background: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 0 var(--border-strong);

  font-size: 1.2rem;

  cursor: pointer;
}

.key.wide {
  flex-basis: calc((100% - 45px) / 10 * 1.45);
  max-width: 92px;

  background: var(--btn-secondary-bg);
}

.key:active {
  background: var(--border);
}
</style>
