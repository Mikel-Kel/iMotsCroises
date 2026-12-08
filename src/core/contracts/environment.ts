import {
  asBoolean,
  asObject,
  asString,
  ContractError,
} from "./read";

/* =========================
   Multi-environment contract

   Reference: ../hometools-proxy/contracts/MULTI_ENV_CONTRACT.md
   (§5 and §10). The app never sends an environment: the proxy
   derives it from the calling device and returns it through
   /api/whoami and the X-HomeTools-Env header.

   No domain capability is needed (docs/CONTRAT.md, D4): the
   capabilities returned by whoami are not read.
========================= */

/* Contract version implemented by the app. */
export const CONTRACT_VERSION =
  "1.10.1";

export const WHOAMI_PATH =
  "/api/whoami";

export const CONTRACT_HEADER =
  "X-HomeTools-Contract";

export const ENV_HEADER =
  "X-HomeTools-Env";

/*
  Proxy error codes (§5.4) that prevent any use of the app:
  device identity, proxy key or environment configuration.
*/
export const ENVIRONMENT_ERROR_CODES: readonly string[] = [
  "ENV_NO_PROVENANCE",
  "ENV_UNKNOWN_DEVICE",
  "ENV_DISABLED",
  "AUTH_INVALID",
  "CONFIG_INVALID",
];

export interface EnvironmentInfo {
  contractVersion: string;
  env: string;
  label: string;
  device: string;
  kind: string;
  isServer: boolean;

  /* Owner of the device (§3.3), the player; null when not declared. */
  owner: string | null;
}

export interface ProxyErrorBody {
  code: string;
  message: string;
}

function contractMajor(
  version: string
): string | null {
  const match =
    /^(\d+)\./.exec(version);

  return match
    ? match[1]
    : null;
}

/* Same MAJOR as the app (§5.4, "Compatibility"). */
export function isContractCompatible(
  version: string
): boolean {
  const major =
    contractMajor(version);

  return (
    major !== null &&
    major === contractMajor(CONTRACT_VERSION)
  );
}

export function readWhoami(
  value: unknown
): EnvironmentInfo {
  const root =
    asObject(value);

  const env =
    asString(root?.env);

  if (!root || !env) {
    throw new ContractError(
      "whoami",
      "environment missing"
    );
  }

  return {
    contractVersion:
      asString(root.contractVersion),

    env,

    label:
      asString(root.label, env),

    device:
      asString(root.device),

    kind:
      asString(root.kind),

    isServer:
      asBoolean(root.isServer),

    owner:
      asString(root.owner).trim() || null,
  };
}

/* Error body { error: { code, message } } (§5.4), or null. */
export function readProxyErrorBody(
  value: unknown
): ProxyErrorBody | null {
  const error =
    asObject(asObject(value)?.error);

  const code =
    asString(error?.code);

  return code
    ? {
        code,
        message: asString(error?.message),
      }
    : null;
}
