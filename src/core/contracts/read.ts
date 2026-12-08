/* =========================
   Defensive reading of published JSON

   Files published by the Mac are read as `unknown`, then
   converted by the reader of each contract. These helpers
   return a safe value; missing data takes the given default.
========================= */

export type JsonObject = Record<string, unknown>;

export function asObject(
  value: unknown
): JsonObject | null {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  )
    ? value as JsonObject
    : null;
}

export function asArray(
  value: unknown
): unknown[] {
  return Array.isArray(value)
    ? value
    : [];
}

export function asString(
  value: unknown,
  fallback = ""
): string {
  return typeof value === "string"
    ? value
    : fallback;
}

export function asNumber(
  value: unknown,
  fallback = 0
): number {
  const number =
    typeof value === "number"
      ? value
      : Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

export function asBoolean(
  value: unknown
): boolean {
  return value === true;
}

/*
  Raised when a file does not have the expected shape: its
  message names the file, to be shown as is.
*/
export class ContractError extends Error {
  constructor(
    fileName: string,
    detail: string
  ) {
    super(`${fileName}: ${detail}`);
    this.name = "ContractError";
  }
}
