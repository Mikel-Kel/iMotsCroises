import {
  readonly,
  ref,
  watch,
} from "vue";

import {
  readStored,
  writeStored,
} from "@/core/services/environment/browserStorage";

import {
  deviceOwner,
  environment,
  storedEnvId,
} from "@/core/services/environment/environmentState";

/* =========================
   Player of the device

   The owner of the device given by /api/whoami, otherwise its
   device name, in lowercase, letters, digits and "-" only
   (docs/games-contract.md §5). Kept on the device
   (ht:<envId>:crosswords.player) for offline use.
========================= */

const PLAYER_CACHE = "crosswords.player";

function normalizePlayer(
  value: string | null
): string | null {
  const player =
    (value ?? "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  return player || null;
}

const current =
  ref<string | null>(null);

/* null: unknown (offline, never connected under this environment). */
export const player =
  readonly(current);

/* Set once at start-up (crosswords.ts). */
export function startPlayerWatch() {
  watch(
    storedEnvId,

    env => {
      if (env && !environment.value) {
        current.value =
          readStored(PLAYER_CACHE, raw => (typeof raw === "string" && raw ? raw : null)) ??
          normalizePlayer(deviceOwner.value);
      }
    },

    {
      immediate: true,
    }
  );

  watch(
    environment,

    info => {
      if (info) {
        current.value = normalizePlayer(info.owner ?? info.device);
        writeStored(PLAYER_CACHE, current.value);
      }
    }
  );
}
