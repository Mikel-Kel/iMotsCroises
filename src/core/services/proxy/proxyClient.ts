/* =========================
   HomeTools proxy client

   Only access point to the Flask proxy of the Mac (exposed
   through Tailscale): URL, API key and X-Proxy-Key header
   are read here only.

   The key is not in the bundle (public repo): entered once
   per device, kept encrypted by proxyKeyVault.ts, and handed
   here in memory by environmentGuard.ts (setProxyKey).

   Multi-environment contract (core/contracts/environment.ts):
   - until the environment is established, only /api/whoami
     is sent;
   - an identity or configuration refusal (§5.4), a contract
     of another MAJOR or an environment different from the one
     at start-up block the app; a refused key (AUTH_INVALID)
     asks for it again.
========================= */

import {
  CONTRACT_HEADER,
  ENV_HEADER,
  ENVIRONMENT_ERROR_CODES,
  isContractCompatible,
  readProxyErrorBody,
  WHOAMI_PATH,
  type ProxyErrorBody,
} from "@/core/contracts/environment";

import {
  blockEnvironment,
  environment,
  environmentEstablished,
} from "@/core/services/environment/environmentState";

const proxyUrl =
  import.meta.env.VITE_PROXY_URL as string | undefined;

/* Decrypted X-Proxy-Key, in memory only. */
let proxyKey: string | null = null;

export function setProxyKey(
  value: string | null
) {
  proxyKey = value;
}

export function hasProxyKey(): boolean {
  return proxyKey !== null;
}

/*
  Past this delay the request is abandoned (Mac asleep,
  Tailscale not reconnected yet, etc.).
*/
const DEFAULT_TIMEOUT_MS =
  30_000;

const GATEWAY_ERROR_STATUSES =
  [502, 503, 504];

export type ProxyErrorKind =
  | "config"
  | "unreachable"
  | "timeout"
  | "environment";

/*
  Failure before any HTTP response, or an answer of the
  Tailscale gateway without the proxy behind it (502, 503,
  504 without a contract error body): "unreachable".
  Environment not established or blocking: "environment".
  Any other error response (404, 500…) is returned as is:
  each caller knows what it means for it.
*/
export class ProxyError extends Error {
  readonly kind: ProxyErrorKind;

  constructor(
    kind: ProxyErrorKind,
    message: string
  ) {
    super(message);

    this.name = "ProxyError";
    this.kind = kind;
  }
}

export interface ProxyRequest {
  method?: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
  body?: BodyInit;
  timeoutMs?: number;
}

function buildUrl(
  path: string,
  params?: Record<string, string>
): string {
  const base =
    (proxyUrl ?? "").replace(
      /\/+$/,
      ""
    );

  const url =
    new URL(base + path);

  for (const [key, value] of Object.entries(params ?? {})) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}

async function readErrorBody(
  response: Response
): Promise<ProxyErrorBody | null> {
  try {
    return readProxyErrorBody(
      await response.clone().json()
    );
  } catch {
    return null;
  }
}

/* Contract and environment announced by every response (§5.1). */
function checkResponseHeaders(
  response: Response,
  path: string
) {
  const contract =
    response.headers.get(CONTRACT_HEADER);

  if (contract && !isContractCompatible(contract)) {
    blockEnvironment({
      kind: "contract",
      proxyVersion: contract,
    });

    throw new ProxyError(
      "environment",
      `Incompatible contract ${contract} (${path})`
    );
  }

  const env =
    response.headers.get(ENV_HEADER);

  const known =
    environment.value;

  if (env && known && env !== known.env) {
    blockEnvironment({
      kind: "changed",
      expected: known.env,
      received: env,
    });

    throw new ProxyError(
      "environment",
      `Environment changed to ${env} (${path})`
    );
  }
}

export async function proxyFetch(
  path: string,
  {
    method = "GET",
    params,
    headers,
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: ProxyRequest = {}
): Promise<Response> {
  if (!proxyUrl) {
    throw new ProxyError(
      "config",
      "Missing VITE_PROXY_URL"
    );
  }

  if (!proxyKey) {
    throw new ProxyError(
      "config",
      "Proxy key not set on this device"
    );
  }

  if (
    path !== WHOAMI_PATH &&
    !environmentEstablished()
  ) {
    throw new ProxyError(
      "environment",
      `Environment not established (${path})`
    );
  }

  const controller =
    new AbortController();

  const timer =
    window.setTimeout(
      () => controller.abort(),
      timeoutMs
    );

  let response: Response;

  try {
    response = await fetch(
      buildUrl(path, params),
      {
        method,
        body,
        cache: "no-store",
        signal: controller.signal,

        headers: {
          "X-Proxy-Key":
            proxyKey,

          ...headers,
        },
      }
    );

  } catch (err) {
    if (controller.signal.aborted) {
      throw new ProxyError(
        "timeout",
        `Proxy did not answer within ${Math.round(timeoutMs / 1000)} s (${path})`
      );
    }

    throw new ProxyError(
      "unreachable",
      `Proxy unreachable (${path}): ${
        err instanceof Error
          ? err.message
          : String(err)
      }`
    );

  } finally {
    window.clearTimeout(timer);
  }

  checkResponseHeaders(response, path);

  if (response.ok) {
    return response;
  }

  const error =
    await readErrorBody(response);

  if (error && ENVIRONMENT_ERROR_CODES.includes(error.code)) {
    blockEnvironment(
      error.code === "AUTH_INVALID"
        ? { kind: "key", rejected: true }
        : { kind: "error", code: error.code, message: error.message }
    );

    throw new ProxyError(
      "environment",
      `${error.code} (${path}): ${error.message}`
    );
  }

  if (!error && GATEWAY_ERROR_STATUSES.includes(response.status)) {
    throw new ProxyError(
      "unreachable",
      `Proxy unavailable (${path}): HTTP ${response.status}`
    );
  }

  return response;
}
