/* =========================
   Fingerprint of a grid

   SHA-256 of the rows joined by "\n", in lowercase hex: the
   solutionHash of a puzzle (docs/games-contract.md §4.3).
   Web Crypto: secure context only (https, localhost).
========================= */

export async function gridHash(
  rows: string[]
): Promise<string> {
  const digest =
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rows.join("\n")));

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
