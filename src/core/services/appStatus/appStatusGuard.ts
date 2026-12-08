import {
  shallowRef,
  watch,
} from "vue";

import {
  APP_STATUS_FILE,
  readAppStatus,
} from "@/core/contracts/appStatus";

import {
  environment,
  environmentEstablished,
} from "@/core/services/environment/environmentState";

import { readDataJson } from "@/core/services/storage/dataStore";

import { log } from "@/core/utils/logger";

/* =========================
   Maintenance

   settings/appStatus.json (contract:
   ../Backend/docs/app-status-contract.md). As in iHomeTools,
   the app is not blocked: banner with the message (App.vue).

   Checked as soon as the environment is established, when
   the app comes back to the foreground and every 5 minutes;
   every minute during a maintenance. At most one check per
   minute. Missing or unreadable file: no maintenance.
   Unreachable proxy: previous state kept, retried at the
   next trigger.
========================= */

export interface Maintenance {
  message: string;
  since: string | null;
}

const MIN_INTERVAL_MS =
  60 * 1000;

const PERIODIC_CHECK_MS =
  5 * 60 * 1000;

/* null: no maintenance. */
export const maintenance =
  shallowRef<Maintenance | null>(null);

let lastCheckAt = 0;

let running = false;

async function checkAppStatus() {
  if (
    running ||
    !environmentEstablished() ||
    Date.now() - lastCheckAt < MIN_INTERVAL_MS
  ) {
    return;
  }

  running = true;
  lastCheckAt = Date.now();

  try {
    const status =
      readAppStatus(await readDataJson(APP_STATUS_FILE));

    maintenance.value =
      status.maintenance
        ? { message: status.message, since: status.since }
        : null;

  } catch (err) {
    log.warn("[AppStatus] check skipped", err);

  } finally {
    running = false;
  }
}

/* Set once at start-up (main.ts). */
export function startAppStatusWatch() {
  watch(
    environment,

    (current, previous) => {
      if (current && !previous) {
        void checkAppStatus();
      }
    }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkAppStatus();
    }
  });

  window.setInterval(() => {
    if (document.visibilityState !== "visible") {
      return;
    }

    if (maintenance.value || Date.now() - lastCheckAt >= PERIODIC_CHECK_MS) {
      void checkAppStatus();
    }
  }, MIN_INTERVAL_MS);
}
