import {
  asBoolean,
  asObject,
  asString,
} from "./read";

/* =========================
   settings/appStatus.json

     { "version": 1, "maintenance": true,
       "message": "…", "since": "2026-11-02T14:00:00Z" }

   Written by the Mac (myTooling, Maintenance section);
   contract: ../Backend/docs/app-status-contract.md.
   Missing or unreadable file: app available.
========================= */

export const APP_STATUS_FILE = "settings/appStatus.json";

export interface AppStatus {
  maintenance: boolean;
  message: string;
  since: string | null;
}

export function readAppStatus(
  raw: unknown
): AppStatus {
  const data =
    asObject(raw);

  return {
    maintenance:
      asBoolean(data?.maintenance),

    message:
      asString(data?.message).trim(),

    since:
      asString(data?.since) || null,
  };
}
