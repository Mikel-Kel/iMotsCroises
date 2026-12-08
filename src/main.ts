import { createApp } from "vue";

import App from "./App.vue";
import "@/assets/theme.css";

import { startAppStatusWatch } from "@/core/services/appStatus/appStatusGuard";
import { startEnvironmentWatch } from "@/core/services/environment/environmentGuard";
import { startVersionWatch } from "@/core/services/version/versionGuard";
import { log } from "@/core/utils/logger";
import { startCrosswords } from "@/features/crosswords/crosswords";

/* ============================
   Start-up

   /api/whoami goes first (environmentGuard.ts); the screens
   wait for the environment, or the one of the vault when
   offline (App.vue). Games (src/features/), then the core
   guards (maintenance, version, environment), which start
   as soon as it is known.
============================ */

const app =
  createApp(App);

app.config.errorHandler = (err, _instance, info) => {
  log.error("[Vue errorHandler]", err, info);
};

window.addEventListener("unhandledrejection", (e) => {
  log.error("[unhandledrejection]", e.reason);
});

app.mount("#app");

startCrosswords();
startAppStatusWatch();
startVersionWatch();
startEnvironmentWatch();
