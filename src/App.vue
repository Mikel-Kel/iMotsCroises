<script setup lang="ts">
import {
  computed,
  ref,
} from "vue";

import appIcon from "@/assets/icons/app.png";

import AppUnavailable from "@/core/components/AppUnavailable.vue";
import SettingsSheet from "@/core/components/SettingsSheet.vue";

import { maintenance } from "@/core/services/appStatus/appStatusGuard";

import { environmentChecking } from "@/core/services/environment/environmentGuard";

import {
  appUsable,
  environment,
  environmentBlock,
} from "@/core/services/environment/environmentState";

import {
  availableVersion,
  declineVersion,
  reloadApp,
} from "@/core/services/version/versionGuard";

import CrosswordsModule from "@/features/crosswords/CrosswordsModule.vue";
import CrosswordsSettings from "@/features/crosswords/components/CrosswordsSettings.vue";

import {
  crosswordIndex,
  indexError,
  indexLoading,
  refreshIndex,
} from "@/features/crosswords/services/crosswordIndexData";

import {
  dayTitle,
  zurichToday,
} from "@/features/crosswords/format";

import {
  closePuzzle,
  openedPuzzleId,
} from "@/features/crosswords/services/navigation";

/* =========================
   App frame

   Header (« Gaming », version, « Actualiser », ⚙︎ for
   « Réglages », one section per game), status
   banner (connection, maintenance, reading error), new
   version banner (« Recharger », « Plus tard »), then the
   crosswords. A home screen comes with a second game.

   While a puzzle is played, the header shows its date and
   « ‹ Grilles » instead of the icon and « Actualiser ».

   The screens open as soon as the environment is known, by
   whoami or, offline, by the key vault (appUsable);
   otherwise « Connexion… » or AppUnavailable.
========================= */

const banner =
  computed(() => {
    if (environmentBlock.value?.kind === "unreachable") {
      return {
        tone: "warning",
        text: "Hors ligne : dernière liste reçue.",
      };
    }

    if (!environment.value) {
      return {
        tone: "neutral",
        text: environmentChecking.value ? "Connexion…" : "Pas encore connecté.",
      };
    }

    if (maintenance.value) {
      const since =
        sinceText(maintenance.value.since);

      return {
        tone: "warning",
        text:
          "Maintenance en cours" +
          (since ? ` depuis le ${since}` : "") +
          (maintenance.value.message ? ` : ${maintenance.value.message}` : "") +
          ".",
      };
    }

    if (indexError.value) {
      return {
        tone: "error",
        text: `Liste des grilles non lue : ${indexError.value}`,
      };
    }

    return null;
  });

/* Start of the maintenance (UTC) → JJ.MM à HH:MM, time of the device. */
function sinceText(
  value: string | null
): string {
  const time =
    Date.parse(value ?? "");

  if (Number.isNaN(time)) {
    return "";
  }

  const date =
    new Date(time);

  const pad =
    (part: number) => String(part).padStart(2, "0");

  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)} à ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const title =
  computed(() => {
    const entry =
      crosswordIndex.value?.puzzles.find(puzzle => puzzle.id === openedPuzzleId.value);

    return entry
      ? dayTitle(entry.date, zurichToday())
      : "Mots croisés";
  });

const version =
  __APP_VERSION__;

const settingsOpen =
  ref(false);
</script>

<template>
  <div
    v-if="appUsable()"
    class="shell"
  >
    <header class="app-header">
      <button
        v-if="openedPuzzleId"
        type="button"
        class="button back"
        @click="closePuzzle"
      >
        ‹ Grilles
      </button>

      <img
        v-else
        class="app-icon"
        :src="appIcon"
        width="48"
        height="48"
        alt=""
        draggable="false"
      >

      <div class="title">
        <h1>{{ title }}</h1>

        <span class="subtitle">Gaming · v{{ version }}</span>
      </div>

      <button
        v-if="environment && !openedPuzzleId"
        type="button"
        class="button"
        :disabled="indexLoading"
        @click="refreshIndex"
      >
        {{ indexLoading ? "Chargement…" : "Actualiser" }}
      </button>

      <button
        type="button"
        class="button settings"
        aria-label="Réglages"
        @click="settingsOpen = true"
      >
        ⚙︎
      </button>
    </header>

    <p
      v-if="banner"
      class="banner"
      :class="banner.tone"
      role="status"
    >
      {{ banner.text }}
    </p>

    <div
      v-if="availableVersion"
      class="banner version"
      role="status"
    >
      <span class="version-text">
        Version {{ availableVersion }} disponible.
      </span>

      <button
        type="button"
        class="button"
        @click="declineVersion"
      >
        Plus tard
      </button>

      <button
        type="button"
        class="button primary"
        @click="reloadApp"
      >
        Recharger
      </button>
    </div>

    <CrosswordsModule />

    <SettingsSheet
      v-if="settingsOpen"
      @close="settingsOpen = false"
    >
      <CrosswordsSettings />
    </SettingsSheet>
  </div>

  <p
    v-else-if="!environmentBlock"
    class="connecting"
  >
    Connexion…
  </p>

  <AppUnavailable />
</template>

<style scoped>
/*
  Fixed screen: header and banners stay in place, only the
  content scrolls (also during the iOS bounce at the top and
  bottom of the list).
*/
.shell {
  position: fixed;
  inset: 0;

  display: flex;
  flex-direction: column;
}

.app-header {
  flex: none;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;

  padding: calc(var(--safe-top) + 10px) var(--gutter) 10px;

  border-bottom: 1px solid var(--border);

  background: var(--surface);
}

.app-icon {
  flex: none;

  border-radius: 11px;

  user-select: none;
}

/* « ‹ Grilles »: same height as the icon. */
.back {
  flex: none;

  min-height: 48px;
  padding: 0 14px;
}

.settings {
  flex: none;

  padding: 0 10px;

  font-size: 1.3rem;
}

/* Title on the left, next to the icon; « Actualiser » and ⚙︎ pushed to the right. */
.title {
  flex: 1;
  min-width: 0;
}

.title h1 {
  margin: 0;

  overflow: hidden;

  font-size: var(--font-size-xl);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subtitle {
  color: var(--text-soft);
  font-size: var(--font-size-xs);
}

.banner {
  flex: none;

  margin: 0;
  padding: 8px var(--gutter);

  font-size: var(--font-size-sm);
}

.banner.neutral {
  background: var(--surface-soft);
  color: var(--text-soft);
}

.banner.warning {
  background: var(--surface-soft);
  color: var(--warning);
}

.banner.error {
  background: var(--surface-soft);
  color: var(--negative);
}

.banner.version {
  display: flex;
  align-items: center;
  gap: 0.5rem;

  background: var(--primary-soft);
  color: var(--primary);
}

.version-text {
  flex: 1;
  min-width: 0;

  font-weight: 600;
}

.banner.version .button {
  min-height: 36px;
}

.connecting {
  margin: 0;
  padding: calc(var(--safe-top) + 2rem) var(--gutter) 2rem;

  color: var(--text-soft);
  text-align: center;
}
</style>
