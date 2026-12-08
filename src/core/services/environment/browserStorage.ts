import { localEnvId } from "./environmentState";

/* =========================
   Device storage (localStorage)

   Keys prefixed ht:<envId>: (multi-environment contract,
   §10), envId known by whoami or, offline, by the key vault.
   Without an environment, nothing is read or written. Names
   start with the game (crosswords.…): on the Mac, Safari
   shares this storage with HomeTools and iHomeTools (same
   origin).

   iOS may clear this storage after a long time unused
   (accepted); an unreadable value is ignored.
========================= */

function storageKey(
  name: string
): string | null {
  const env =
    localEnvId();

  return env
    ? `ht:${env}:${name}`
    : null;
}

/* Stored value, converted by read; null when missing or unreadable. */
export function readStored<T>(
  name: string,
  read: (raw: unknown) => T
): T | null {
  const key =
    storageKey(name);

  if (!key) {
    return null;
  }

  try {
    const text =
      localStorage.getItem(key);

    return text === null
      ? null
      : read(JSON.parse(text) as unknown);

  } catch {
    return null;
  }
}

/* False when writing fails (storage full or unavailable). */
export function writeStored(
  name: string,
  value: unknown
): boolean {
  const key =
    storageKey(name);

  if (!key) {
    return false;
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
