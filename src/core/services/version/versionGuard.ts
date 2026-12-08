import {
  ref,
  watch,
} from "vue";

import {
  APP_PARAMETERS_FILE,
  readReferenceVersion,
} from "@/core/contracts/appParameters";

import {
  environment,
  environmentEstablished,
} from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import { log } from "@/core/utils/logger";

/* =========================
   Version check

   Same rules as iHomeTools: compares the app with the
   reference version (iMotsCroisesVersion of
   settings/AppParameters.json, written at delivery):
   - as soon as the environment is established;
   - when the app comes back to the foreground;
   - every 5 minutes while the page is visible.
   At most one completed check per minute; a missing or
   unreadable reference, or an unreachable proxy, blocks
   nothing and is retried at the next trigger.

   App too old: banner (App.vue) with « Recharger » and
   « Plus tard » (no banner for this version for 30 minutes).
   The reload adds the version to the address (?v=…) to get
   round the cache of index.html (GitHub Pages, 10 min).
========================= */

const CHECK_INTERVAL_MS =
  60 * 1000;

const PERIODIC_CHECK_MS =
  5 * 60 * 1000;

const PROMPT_AGAIN_AFTER_MS =
  30 * 60 * 1000;

/* Deployed version newer than the app; null otherwise or after « Plus tard ». */
export const availableVersion =
  ref<string | null>(null);

let lastCheckAt = 0;

let running = false;

let declined: { version: string; at: number } | null = null;

/* -1 if a < b, 0 if equal, 1 if a > b (x.y.z). */
function compareVersions(
  a: string,
  b: string
): number {
  const pa =
    a.split(".").map(Number);

  const pb =
    b.split(".").map(Number);

  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na =
      pa[i] ?? 0;

    const nb =
      pb[i] ?? 0;

    if (na !== nb) {
      return na > nb ? 1 : -1;
    }
  }

  return 0;
}

async function checkAppVersion() {
  if (
    running ||
    !environmentEstablished() ||
    Date.now() - lastCheckAt < CHECK_INTERVAL_MS
  ) {
    return;
  }

  running = true;

  try {
    const reference =
      readReferenceVersion(await readDataJson(APP_PARAMETERS_FILE));

    if (!reference) {
      log.warn("[Version] no reference version");
      return;
    }

    lastCheckAt = Date.now();

    const outdated =
      compareVersions(__APP_VERSION__, reference) < 0;

    const recentlyDeclined =
      declined !== null &&
      declined.version === reference &&
      Date.now() - declined.at < PROMPT_AGAIN_AFTER_MS;

    availableVersion.value =
      outdated && !recentlyDeclined
        ? reference
        : null;

  } catch (err) {
    log.warn("[Version] check skipped", err);

  } finally {
    running = false;
  }
}

/* « Plus tard »: no banner for this version for 30 minutes. */
export function declineVersion() {
  if (availableVersion.value) {
    declined = {
      version: availableVersion.value,
      at: Date.now(),
    };
  }

  availableVersion.value = null;
}

/* « Recharger ». */
export function reloadApp() {
  const version =
    availableVersion.value;

  if (!version) {
    return;
  }

  const url =
    new URL(window.location.href);

  url.searchParams.set("v", version);

  window.location.replace(url.toString());
}

/* Set once at start-up (main.ts). */
export function startVersionWatch() {
  watch(
    environment,

    (current, previous) => {
      if (current && !previous) {
        void checkAppVersion();
      }
    }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkAppVersion();
    }
  });

  window.setInterval(() => {
    if (document.visibilityState === "visible") {
      void checkAppVersion();
    }
  }, PERIODIC_CHECK_MS);
}
