import { ref } from "vue";

import { ContractError } from "@/core/contracts/read";
import { log } from "@/core/utils/logger";

import {
  hasProxyKey,
  ProxyError,
  proxyFetch,
  setProxyKey,
} from "@/core/services/proxy/proxyClient";

import {
  loadProxyKey,
  saveProxyKey,
  type StoredProxyKey,
} from "@/core/services/proxy/proxyKeyVault";

import {
  isContractCompatible,
  readWhoami,
  WHOAMI_PATH,
} from "@/core/contracts/environment";

import {
  readStored,
  writeStored,
} from "./browserStorage";

import {
  blockEnvironment,
  deviceOwner,
  environment,
  environmentBlock,
  requiresReload,
  storedEnvId,
} from "./environmentState";

/* =========================
   Start-up under contract

   /api/whoami is the first call to the proxy. On failure the
   app stays blocked (AppUnavailable.vue) and retries every
   minute and when it comes back to the foreground, except an
   incompatible contract or a changed environment, which need
   a reload, and a missing or refused key, which waits to be
   entered (submitProxyKey).

   Proxy key: read from the device vault (proxyKeyVault.ts)
   before whoami, which requires it. Once the environment is
   known, it is stored under it if it was just entered or if
   it was stored under another one (device reassigned). The
   vault environment (storedEnvId) lets the app open offline,
   with the last known owner of the device (ht:<envId>:owner).

   Same behaviour as HomeTools and iHomeTools: a fix made on
   one side is carried over to the others.
========================= */

const RETRY_INTERVAL_MS =
  60 * 1000;

const OWNER_CACHE = "owner";

export const environmentChecking =
  ref(false);

/* Key in memory and environment under which it is stored (null: entered, not stored yet). */
let keySource: { env: string | null; value: string } | null = null;

async function readStoredKey(): Promise<StoredProxyKey | null> {
  try {
    return await loadProxyKey();
  } catch (e) {
    log.warn("[Vault] proxy key not readable", e);
    return null;
  }
}

async function rememberProxyKey(
  env: string
) {
  if (!keySource || keySource.env === env) {
    return;
  }

  try {
    await saveProxyKey(env, keySource.value);
    keySource = { env, value: keySource.value };
  } catch (e) {
    /* Key kept in memory: it will be asked again at the next launch. */
    log.warn("[Vault] proxy key not saved", e);
  }
}

export async function loadEnvironment() {

  if (environmentChecking.value) {
    return;
  }

  environmentChecking.value = true;

  try {

    if (!hasProxyKey()) {
      const stored =
        await readStoredKey();

      if (!stored) {
        blockEnvironment({ kind: "key", rejected: false });
        return;
      }

      keySource = stored;
      storedEnvId.value = stored.env;
      setProxyKey(stored.value);

      deviceOwner.value =
        readStored(OWNER_CACHE, raw => (typeof raw === "string" && raw ? raw : null));
    }

    const response =
      await proxyFetch(WHOAMI_PATH);

    if (!response.ok) {
      blockEnvironment({
        kind: "error",
        code: null,
        message: `Environment request failed (HTTP ${response.status}).`,
      });
      return;
    }

    const info =
      readWhoami(await response.json());

    if (!isContractCompatible(info.contractVersion)) {
      blockEnvironment({
        kind: "contract",
        proxyVersion: info.contractVersion,
      });
      return;
    }

    const known =
      environment.value;

    if (known && known.env !== info.env) {
      blockEnvironment({
        kind: "changed",
        expected: known.env,
        received: info.env,
      });
      return;
    }

    await rememberProxyKey(info.env);

    environment.value = info;
    storedEnvId.value = info.env;
    environmentBlock.value = null;

    deviceOwner.value = info.owner;
    writeStored(OWNER_CACHE, info.owner);

  } catch (err) {

    if (err instanceof ProxyError) {
      if (err.kind === "unreachable" || err.kind === "timeout") {
        blockEnvironment({ kind: "unreachable" });
      } else if (err.kind === "config") {
        blockEnvironment({ kind: "error", code: null, message: err.message });
      }
      /* "environment": the block is already set by proxyFetch. */
      if (environmentBlock.value?.kind === "key") {
        keySource = null;
        setProxyKey(null);
      }
    } else if (err instanceof ContractError) {
      blockEnvironment({ kind: "error", code: null, message: err.message });
    } else {
      blockEnvironment({ kind: "error", code: null, message: String(err) });
    }

  } finally {

    environmentChecking.value = false;

  }

}

/* Key entered in AppUnavailable.vue: tried by whoami, stored if accepted. */
export async function submitProxyKey(
  value: string
) {
  const key =
    value.trim();

  if (!key) {
    return;
  }

  keySource = { env: null, value: key };
  setProxyKey(key);

  await loadEnvironment();
}

function retryIfBlocked() {

  const block =
    environmentBlock.value;

  if (
    document.visibilityState === "visible" &&
    block !== null &&
    block.kind !== "key" &&
    !requiresReload(block)
  ) {
    void loadEnvironment();
  }

}

/* First call and retries, set once at start-up (main.ts). */
export function startEnvironmentWatch() {

  void loadEnvironment();

  document.addEventListener("visibilitychange", retryIfBlocked);

  window.setInterval(retryIfBlocked, RETRY_INTERVAL_MS);

}
