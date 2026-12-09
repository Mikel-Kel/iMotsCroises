<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";

import { log } from "@/core/utils/logger";

import { fetchPage } from "@/features/crosswords/services/pageData";

/* =========================
   Page of the newspaper

   Full screen above the app: the PDF is read through the proxy
   (pageData.ts), then shown in a frame. « Partager »: share
   sheet of iOS with the file (full preview, Files, print…),
   otherwise « Télécharger ». The app is never left: a home
   screen web app has no back button. File released on close.
========================= */

const props =
  defineProps<{
    page: string;
    title: string;
  }>();

const emit =
  defineEmits<{
    close: [];
  }>();

const file =
  ref<File | null>(null);

const url =
  ref("");

const error =
  ref("");

const shareError =
  ref("");

let closed = false;

/* File sharing possible on this device. */
const canShare =
  computed(() =>
    file.value !== null &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file.value] })
  );

async function share() {
  if (!file.value) {
    return;
  }

  shareError.value = "";

  try {
    await navigator.share({ files: [file.value], title: props.title });

  } catch (err) {
    /* Sheet closed without a choice: nothing to say. */
    if (!(err instanceof DOMException && err.name === "AbortError")) {
      shareError.value = "Partage impossible sur cet appareil.";
    }
  }
}

onMounted(async () => {
  try {
    const loaded =
      await fetchPage(props.page);

    if (closed) {
      return;
    }

    file.value = loaded;
    url.value = URL.createObjectURL(loaded);

  } catch (err) {
    log.warn("[Crosswords] page not read", err);

    error.value =
      err instanceof Error
        ? err.message
        : String(err);
  }
});

onBeforeUnmount(() => {
  closed = true;

  if (url.value) {
    URL.revokeObjectURL(url.value);
  }
});
</script>

<template>
  <Teleport to="body">
    <section
      class="viewer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="page-viewer-title"
    >
      <header class="viewer-header">
        <h2 id="page-viewer-title">
          {{ title }}
        </h2>

        <button
          v-if="canShare"
          type="button"
          class="button"
          @click="share"
        >
          Partager
        </button>

        <a
          v-else-if="url"
          class="button"
          :href="url"
          :download="file?.name"
        >
          Télécharger
        </a>

        <button
          type="button"
          class="button"
          @click="emit('close')"
        >
          Fermer
        </button>
      </header>

      <p
        v-if="shareError"
        class="message"
        role="status"
      >
        {{ shareError }}
      </p>

      <div class="viewer-body">
        <p
          v-if="error"
          class="state error"
        >
          {{ error }}
        </p>

        <p
          v-else-if="!url"
          class="state"
        >
          Chargement…
        </p>

        <iframe
          v-else
          class="pdf"
          :src="url"
          :title="title"
        />
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.viewer {
  position: fixed;
  inset: 0;
  z-index: 2500;

  display: flex;
  flex-direction: column;

  background: var(--bg);
}

.viewer-header {
  flex: none;

  display: flex;
  align-items: center;
  gap: 0.75rem;

  padding: calc(var(--safe-top) + 10px) var(--gutter) 10px;

  border-bottom: 1px solid var(--border);

  background: var(--surface);
}

.viewer-header h2 {
  flex: 1;
  min-width: 0;

  margin: 0;

  font-size: var(--font-size-md);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer-header a.button {
  display: inline-flex;
  align-items: center;

  text-decoration: none;
}

.message {
  flex: none;

  margin: 0;
  padding: 8px var(--gutter);

  background: var(--surface-soft);
  color: var(--warning);
  font-size: var(--font-size-sm);
}

.viewer-body {
  flex: 1;
  min-height: 0;

  display: flex;
  flex-direction: column;

  padding-bottom: var(--safe-bottom);
}

.state {
  margin: 0;
  padding: 2rem var(--gutter);

  color: var(--text-soft);
  text-align: center;
}

.state.error {
  color: var(--negative);
}

.pdf {
  flex: 1;

  width: 100%;

  border: none;

  background: #ffffff;
}
</style>
