<script setup lang="ts">
import {
  crosswordSettings,
  setMysteryWord,
} from "@/features/crosswords/services/settings";

/* =========================
   « Mots croisés » section of « Réglages »
========================= */

function onMysteryWord(
  event: Event
) {
  setMysteryWord((event.target as HTMLInputElement).checked);
}
</script>

<template>
  <section class="settings-section">
    <h3>Mots croisés</h3>

    <label class="setting">
      <span class="setting-text">
        <span class="setting-name">Jouer avec le mot mystère</span>
        <span class="setting-hint">Cases grisées et numérotées, comme dans le journal.</span>
      </span>

      <input
        type="checkbox"
        class="switch"
        role="switch"
        :checked="crosswordSettings.mysteryWord"
        @change="onMysteryWord"
      >
    </label>
  </section>
</template>

<style scoped>
.settings-section h3 {
  margin: 0 0 8px;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  padding: 12px 14px;

  border: 1px solid var(--border);
  border-radius: 12px;

  background: var(--surface);

  cursor: pointer;
}

.setting-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.setting-name {
  font-size: var(--font-size-md);
}

.setting-hint {
  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

/* iOS-like switch. */
.switch {
  flex: none;
  appearance: none;
  position: relative;

  width: 48px;
  height: 28px;
  margin: 0;

  border-radius: 999px;

  background: var(--border-strong);

  cursor: pointer;
  transition: background 0.2s;
}

.switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;

  width: 24px;
  height: 24px;

  border-radius: 50%;

  background: #fff;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);

  transition: transform 0.2s;
}

.switch:checked {
  background: var(--positive);
}

.switch:checked::after {
  transform: translateX(20px);
}

.switch:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
</style>
