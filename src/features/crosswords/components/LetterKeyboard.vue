<script setup lang="ts">
/* =========================
   Letter keyboard of the app

   Swiss QWERTZ layout, letters A–Z only: no autocorrection,
   no accents, and the grid stays visible. Shown on touch
   screens (iPhone, iPad); a physical keyboard works as well.
   ⇄ switches the direction, ⌫ erases. With navigation (wide
   screen, where the clue bar and its ‹ › are not shown), ‹ and
   › on both sides of the keys go to the previous and next word,
   and the keys are smaller: more room for the grid.
========================= */

defineProps<{
  navigation: boolean;
}>();

const emit =
  defineEmits<{
    input: [letter: string];
    erase: [];
    toggle: [];
    step: [delta: 1 | -1];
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
    :class="{ compact: navigation }"
    role="group"
    aria-label="Clavier"
  >
    <button
      v-if="navigation"
      type="button"
      class="step"
      aria-label="Mot précédent"
      @click="emit('step', -1)"
    >
      ‹
    </button>

    <div class="keys">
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

    <button
      v-if="navigation"
      type="button"
      class="step"
      aria-label="Mot suivant"
      @click="emit('step', 1)"
    >
      ›
    </button>
  </div>
</template>

<style scoped>
.keyboard {
  display: flex;
  align-items: stretch;
  gap: 8px;

  padding: 8px 4px calc(var(--safe-bottom) + 8px);

  background: var(--surface-soft);

  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.keys {
  flex: 1;
  min-width: 0;

  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* ‹ and ›: full height of the keyboard, easy to reach with the thumbs. */
.step {
  flex: none;

  width: 72px;

  border: none;
  border-radius: 8px;

  background: var(--btn-secondary-bg);
  color: var(--primary);
  box-shadow: 0 1px 0 var(--border-strong);

  font-size: 2rem;

  cursor: pointer;
}

.step:active {
  background: var(--border);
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

/* Wide screen: lower keys, the grid gets the height saved. */
.compact {
  gap: 6px;

  padding: 5px 4px calc(var(--safe-bottom) + 5px);
}

.compact .keys {
  gap: 5px;
}

.compact .key {
  height: 34px;

  font-size: 1.05rem;
}

.compact .step {
  width: 60px;

  font-size: 1.7rem;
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
