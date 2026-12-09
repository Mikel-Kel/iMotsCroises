import { proxyFetch } from "@/core/services/proxy/proxyClient";

/* =========================
   Data store (Object Storage)

   Reads the files published by the Mac and writes the
   progress of the players in the data store, always through
   the proxy (/api/s3/read, /api/s3/write): never a direct S3
   access (Hetzner refuses requests signed by the browser).
   The request names the store, never the bucket
   (multi-environment contract, §6).
========================= */

const DATA_STORE = "data";

function normalizeKey(
  path: string
): string {
  return path
    .trim()
    .replace(/^\/+/, "")
    .replace(/\/+/g, "/");
}

/* JSON of the object, null when it does not exist. */
export async function readDataJson(
  path: string
): Promise<unknown | null> {
  const key =
    normalizeKey(path);

  const response =
    await proxyFetch(
      "/api/s3/read",
      { params: { store: DATA_STORE, key } }
    );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      `Read failed: HTTP ${response.status} for ${key}`
    );
  }

  const text =
    await response.text();

  try {
    return JSON.parse(text) as unknown;
  } catch (err) {
    throw new Error(
      `Invalid JSON in ${key}: ${
        err instanceof Error
          ? err.message
          : String(err)
      }`
    );
  }
}

/* Writes (or replaces) the JSON object. */
export async function writeDataJson(
  path: string,
  data: unknown
): Promise<void> {
  const key =
    normalizeKey(path);

  const response =
    await proxyFetch(
      "/api/s3/write",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          store: DATA_STORE,
          key,
          content: JSON.stringify(data, null, 2),
          contentType: "application/json; charset=utf-8",
        }),
      }
    );

  if (!response.ok) {
    throw new Error(
      `Write failed: HTTP ${response.status} for ${key}`
    );
  }
}
