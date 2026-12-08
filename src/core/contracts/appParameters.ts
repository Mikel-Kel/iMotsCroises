import {
  asObject,
  asString,
} from "./read";

/* =========================
   settings/AppParameters.json: reference version

   Key iMotsCroisesVersion, written by myTooling at each
   delivery of the app (Deliver). The rest of the file is
   neither kept nor logged.
========================= */

export const APP_PARAMETERS_FILE = "settings/AppParameters.json";

/* Reference x.y.z version; null when missing or unreadable. */
export function readReferenceVersion(
  raw: unknown
): string | null {
  const version =
    asString(asObject(raw)?.iMotsCroisesVersion).trim();

  return /^\d+\.\d+\.\d+$/.test(version)
    ? version
    : null;
}
