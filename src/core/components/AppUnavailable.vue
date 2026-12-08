<script setup lang="ts">
import { ref } from "vue";

import { CONTRACT_VERSION } from "@/core/contracts/environment";

import {
  environmentChecking,
  loadEnvironment,
  submitProxyKey,
} from "@/core/services/environment/environmentGuard";

import {
  appUsable,
  environmentBlock,
  requiresReload,
} from "@/core/services/environment/environmentState";

/* =========================
   "App unavailable" screen

   Covers the whole app until the environment is established
   (environmentGuard.ts): proxy refusal, incompatible
   contract, changed environment or unreachable proxy
   (Tailscale off, Mac asleep). « Réessayer » sends
   /api/whoami again, « Recharger » reloads the app. Proxy key
   missing or refused: entered once per device
   (« Connecter »). Unreachable proxy with a key already
   stored: the app stays usable offline (appUsable), a banner
   says so (App.vue).
========================= */

function reloadApp() {
  window.location.reload();
}

const keyInput =
  ref("");

async function connect() {
  if (!keyInput.value.trim() || environmentChecking.value) {
    return;
  }

  await submitProxyKey(keyInput.value);

  keyInput.value = "";
}
</script>

<template>
  <div
    v-if="environmentBlock && !appUsable()"
    class="unavailable"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="unavailable-title"
  >
    <section
      v-if="environmentBlock.kind === 'key'"
      class="card"
    >
      <h1 id="unavailable-title">
        {{ environmentBlock.rejected ? "Clé du proxy refusée" : "Clé du proxy requise" }}
      </h1>

      <p class="message">
        {{
          environmentBlock.rejected
            ? "Les services de la maison ont refusé cette clé. Saisis la clé actuelle du proxy."
            : "Saisis la clé du proxy HomeTools. Elle n'est demandée qu'une fois sur cet appareil et y est gardée chiffrée."
        }}
      </p>

      <input
        v-model="keyInput"
        class="key-input"
        type="password"
        autocomplete="off"
        aria-label="Clé du proxy"
        :disabled="environmentChecking"
        @keyup.enter="connect"
      >

      <button
        type="button"
        class="button primary"
        :disabled="environmentChecking || !keyInput.trim()"
        @click="connect"
      >
        {{ environmentChecking ? "Vérification…" : "Connecter" }}
      </button>
    </section>

    <section
      v-else
      class="card"
    >
      <template v-if="environmentBlock.kind === 'unreachable'">
        <h1 id="unavailable-title">Services de la maison injoignables</h1>

        <p class="message">
          Le serveur ne répond pas. Vérifie que Tailscale est activé, et que le serveur est allumé et connecté.
        </p>
      </template>

      <template v-else-if="environmentBlock.kind === 'error'">
        <h1 id="unavailable-title">Mots croisés n'est pas disponible</h1>

        <p
          v-if="environmentBlock.message"
          class="message"
        >
          {{ environmentBlock.message }}
        </p>

        <p
          v-if="environmentBlock.code"
          class="code"
        >
          {{ environmentBlock.code }}
        </p>
      </template>

      <template v-else-if="environmentBlock.kind === 'contract'">
        <h1 id="unavailable-title">Version incompatible</h1>

        <p class="message">
          Cette app suit le contrat {{ CONTRACT_VERSION }} ; les services de la maison suivent le
          contrat {{ environmentBlock.proxyVersion || "(inconnu)" }}.
          Recharge pour obtenir la version correspondante de l'app.
        </p>
      </template>

      <template v-else-if="environmentBlock.kind === 'changed'">
        <h1 id="unavailable-title">Environnement changé</h1>

        <p class="message">
          Cet appareil appartient maintenant à l'environnement {{ environmentBlock.received }}
          au lieu de {{ environmentBlock.expected }}. Recharge pour continuer.
        </p>
      </template>

      <p
        v-if="!requiresReload(environmentBlock)"
        class="detail"
      >
        L'app réessaie toutes les minutes.
      </p>

      <button
        v-if="requiresReload(environmentBlock)"
        type="button"
        class="button primary"
        @click="reloadApp"
      >
        Recharger
      </button>

      <button
        v-else
        type="button"
        class="button primary"
        :disabled="environmentChecking"
        @click="loadEnvironment"
      >
        {{ environmentChecking ? "Vérification…" : "Réessayer" }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.unavailable {
  position: fixed;
  inset: 0;
  z-index: 3000;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: calc(var(--safe-top) + var(--gutter)) var(--gutter) calc(var(--safe-bottom) + var(--gutter));

  background: var(--bg);
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;

  width: 100%;
  max-width: 420px;
  padding: 28px 20px;

  border: 1px solid var(--border);
  border-radius: 16px;

  background: var(--surface);
  box-shadow: var(--shadow-lg);

  text-align: center;
}

.card h1 {
  margin: 0;

  font-size: var(--font-size-lg);
}

.message {
  margin: 0;

  white-space: pre-wrap;
}

.key-input {
  width: 100%;
}

.code {
  margin: 0;

  color: var(--text-soft);
  font-family: ui-monospace, Menlo, monospace;
  font-size: var(--font-size-sm);
}

.detail {
  margin: 0;

  color: var(--text-soft);
  font-size: var(--font-size-sm);
}
</style>
