<script setup lang="ts">
import type {
  HelpAction,
  HelpScope,
} from "@/features/crosswords/model/useCrosswordGame";

/* =========================
   « Vérifier » and « Révéler »

   Panel at the bottom of the screen: the cell, the word or the
   whole grid, and the page of the newspaper (which prints the
   solution). Only from the day after the issue
   (solutionAvailable, docs/games-contract.md §4.7); before
   that, the buttons are disabled and the panel says why.
========================= */

defineProps<{
  available: boolean;
  busy: boolean;
}>();

const emit =
  defineEmits<{
    action: [action: HelpAction, scope: HelpScope];
    page: [];
    close: [];
  }>();

const SCOPES: { scope: HelpScope; label: string }[] = [
  { scope: "cell", label: "La case" },
  { scope: "word", label: "Le mot" },
  { scope: "grid", label: "La grille" },
];

const ACTIONS: { action: HelpAction; title: string }[] = [
  { action: "check", title: "Vérifier" },
  { action: "reveal", title: "Révéler" },
];
</script>

<template>
  <div
    class="backdrop"
    @click.self="emit('close')"
  >
    <div
      class="panel"
      role="dialog"
      aria-modal="true"
      aria-label="Aide"
    >
      <p
        v-if="!available"
        class="note"
      >
        La solution n'est publiée que le lendemain de la parution : vérifier, révéler et voir la page seront possibles demain.
      </p>

      <section
        v-for="entry in ACTIONS"
        :key="entry.action"
        class="group"
      >
        <h2>{{ entry.title }}</h2>

        <div class="choices">
          <button
            v-for="choice in SCOPES"
            :key="choice.scope"
            type="button"
            class="button"
            :disabled="!available || busy"
            @click="emit('action', entry.action, choice.scope)"
          >
            {{ choice.label }}
          </button>
        </div>
      </section>

      <button
        type="button"
        class="button"
        :disabled="!available"
        @click="emit('page')"
      >
        Page du journal
      </button>

      <button
        type="button"
        class="button close"
        @click="emit('close')"
      >
        Fermer
      </button>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;

  display: flex;
  align-items: flex-end;
  justify-content: center;

  background: rgb(0 0 0 / 0.3);
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;

  width: 100%;
  max-width: 480px;
  padding: 16px var(--gutter) calc(var(--safe-bottom) + 16px);

  border-radius: 16px 16px 0 0;

  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.note {
  margin: 0;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
}

.group h2 {
  margin: 0 0 6px;

  font-size: var(--font-size-md);
}

.choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.close {
  align-self: center;
}
</style>
