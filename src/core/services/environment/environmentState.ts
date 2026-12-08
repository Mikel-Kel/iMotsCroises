import { ref, shallowRef } from "vue";

import type { EnvironmentInfo } from "@/core/contracts/environment";

/* =========================
   Environment of the device

   Filled by /api/whoami at start-up (environmentGuard.ts).
   The environment is "established" once known and as long
   as it is not blocked. Before that, only /api/whoami goes
   to the proxy (proxyClient.ts) and the screens are not
   mounted (App.vue).

   Offline: the environment under which the proxy key is
   stored (storedEnvId, read from the vault before whoami) is
   enough to open the app with the data kept on the device;
   "unreachable" is then only a banner (App.vue).

   Blocks, shown by AppUnavailable.vue:
   - error: proxy refusal (§5.4) or unusable answer; code
     null when the error comes from the app;
   - contract: contract MAJOR different from the app's;
   - changed: the device moved to another environment during
     the session;
   - unreachable: the proxy does not answer (Tailscale off,
     Mac asleep);
   - key: proxy key missing on the device, or refused
     (rejected); waits for it to be entered.
========================= */

export type EnvironmentBlock =
  | { kind: "error"; code: string | null; message: string }
  | { kind: "contract"; proxyVersion: string }
  | { kind: "changed"; expected: string; received: string }
  | { kind: "unreachable" }
  | { kind: "key"; rejected: boolean };

export const environment =
  shallowRef<EnvironmentInfo | null>(null);

/*
  Owner of the device (whoami, contract §3.3): the player
  (docs/games-contract.md §5). Offline, the last one known
  (environmentGuard.ts). null: not declared in
  environments.json.
*/
export const deviceOwner =
  ref<string | null>(null);

export const environmentBlock =
  shallowRef<EnvironmentBlock | null>(null);

/* Environment of the key stored in the vault, then the one of whoami. */
export const storedEnvId =
  ref<string | null>(null);

/* Environment of the device storage: known by whoami, otherwise by the vault. */
export function localEnvId(): string | null {
  return environment.value?.env ?? storedEnvId.value;
}

/*
  The app can open: environment known, or only unreachable
  (or being checked) with a key already stored.
*/
export function appUsable(): boolean {
  const block =
    environmentBlock.value;

  return (
    environment.value !== null ||
    (
      storedEnvId.value !== null &&
      (block === null || block.kind === "unreachable")
    )
  );
}

export function environmentEstablished(): boolean {
  return (
    environment.value !== null &&
    environmentBlock.value === null
  );
}

/* Incompatible contract or changed environment: only a reload gets out of it. */
export function requiresReload(
  block: EnvironmentBlock | null
): boolean {
  return (
    block?.kind === "contract" ||
    block?.kind === "changed"
  );
}

export function blockEnvironment(
  block: EnvironmentBlock
) {
  if (!requiresReload(environmentBlock.value)) {
    environmentBlock.value = block;
  }
}
