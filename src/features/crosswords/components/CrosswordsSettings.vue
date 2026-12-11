<script setup lang="ts">
import { computed } from "vue";

import {
  appearanceStyle,
  crosswordSettings,
  ERROR_COLORS,
  ERROR_STYLES,
  LETTER_FONTS,
  LETTER_SIZES,
  LETTER_WEIGHTS,
  updateSettings,
  type CrosswordSettings,
} from "@/features/crosswords/services/settings";

/* =========================
   « Mots croisés » section of « Réglages »

   Mystery word; « Vérifier » the day of the issue; letters of
   the grid (font, size, thickness);
   wrong cells after « Vérifier » (style, colour). The preview
   shows a word of the grid with these settings, its fourth
   letter wrong.
========================= */

type ChoiceKey = Exclude<keyof CrosswordSettings, "mysteryWord" | "sameDayCheck">;

type ChoiceGroup = {
  key: ChoiceKey;
  title: string;
  choices: { value: string; label: string; family?: string }[];
};

const LETTER_GROUPS: ChoiceGroup[] = [
  { key: "letterFont", title: "Police", choices: LETTER_FONTS },
  { key: "letterSize", title: "Taille", choices: LETTER_SIZES },
  { key: "letterWeight", title: "Épaisseur", choices: LETTER_WEIGHTS },
];

const ERROR_GROUPS: ChoiceGroup[] = [
  { key: "errorStyle", title: "Style", choices: ERROR_STYLES },
  { key: "errorColor", title: "Couleur", choices: ERROR_COLORS },
];

const SECTIONS = [
  { title: "Lettres de la grille", groups: LETTER_GROUPS },
  { title: "Cases en erreur", groups: ERROR_GROUPS },
];

const PREVIEW = "GRILLE";
const PREVIEW_WRONG = 3;

const previewStyle =
  computed(() => appearanceStyle(crosswordSettings.value));

function choose(
  key: ChoiceKey,
  value: string
) {
  updateSettings({ [key]: value } as Partial<CrosswordSettings>);
}

function onSwitch(
  key: "mysteryWord" | "sameDayCheck",
  event: Event
) {
  updateSettings({ [key]: (event.target as HTMLInputElement).checked });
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
        @change="onSwitch('mysteryWord', $event)"
      >
    </label>

    <label class="setting">
      <span class="setting-text">
        <span class="setting-name">Vérifier le jour même</span>
        <span class="setting-hint">Le mot ou la grille, sans rien révéler ; la case et « Révéler » restent pour le lendemain.</span>
      </span>

      <input
        type="checkbox"
        class="switch"
        role="switch"
        :checked="crosswordSettings.sameDayCheck"
        @change="onSwitch('sameDayCheck', $event)"
      >
    </label>

    <div
      class="preview"
      :class="`errors-${crosswordSettings.errorStyle}`"
      :style="previewStyle"
      aria-hidden="true"
    >
      <span
        v-for="(letter, index) in PREVIEW"
        :key="index"
        class="preview-cell"
        :class="{ wrong: index === PREVIEW_WRONG }"
      >
        {{ letter }}
      </span>
    </div>

    <div
      v-for="section in SECTIONS"
      :key="section.title"
      class="setting block"
    >
      <span class="setting-name">{{ section.title }}</span>

      <fieldset
        v-for="group in section.groups"
        :key="group.key"
        class="group"
      >
        <legend>{{ group.title }}</legend>

        <div class="choices">
          <label
            v-for="choice in group.choices"
            :key="choice.value"
            class="choice"
            :class="{ selected: crosswordSettings[group.key] === choice.value }"
            :style="choice.family ? { fontFamily: choice.family } : undefined"
          >
            <input
              type="radio"
              :name="group.key"
              :value="choice.value"
              :checked="crosswordSettings[group.key] === choice.value"
              @change="choose(group.key, choice.value)"
            >
            {{ choice.label }}
          </label>
        </div>
      </fieldset>
    </div>
  </section>
</template>

<style scoped>
.settings-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.settings-section h3 {
  margin: 0;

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

/* Several groups of choices under a title. */
.setting.block {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;

  cursor: default;
}

.setting-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.setting-name {
  font-size: var(--font-size-md);
  font-weight: 600;
}

.setting-hint {
  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

/* Preview: a word of the grid, as the grid draws it. */
.preview {
  --cell: 44px;

  display: flex;
  justify-content: center;
  gap: 1px;

  align-self: center;

  padding: 1px;

  background: var(--grid-line);
}

.preview-cell {
  display: flex;
  align-items: center;
  justify-content: center;

  width: var(--cell);
  height: var(--cell);

  background: var(--grid-cell);
  color: var(--grid-letter);

  font-family: var(--letter-family);
  font-size: calc(var(--cell) * var(--letter-size));
  font-weight: var(--letter-weight);
  line-height: 1;
}

.errors-text .preview-cell.wrong,
.errors-fill .preview-cell.wrong {
  color: var(--wrong);
}

.errors-fill .preview-cell.wrong {
  background-color: var(--wrong-bg);
}

.errors-strike .preview-cell.wrong {
  background-image:
    linear-gradient(
      to top right,
      transparent calc(50% - 1.5px),
      var(--wrong) calc(50% - 1.5px),
      var(--wrong) calc(50% + 1.5px),
      transparent calc(50% + 1.5px)
    );
}

.group {
  margin: 0;
  padding: 0;

  border: none;
}

.group legend {
  margin-bottom: 6px;
  padding: 0;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.choice {
  padding: 7px 12px;

  border: 1px solid var(--border-strong);
  border-radius: 999px;

  background: var(--surface-soft);
  color: var(--text);

  font-size: var(--font-size-sm);

  cursor: pointer;
}

.choice.selected {
  border-color: var(--primary);

  background: var(--primary-soft);
  color: var(--primary);
}

.choice:has(input:focus-visible) {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* The radio itself is hidden: the whole pill is the choice. */
.choice input {
  position: absolute;

  opacity: 0;
  pointer-events: none;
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
