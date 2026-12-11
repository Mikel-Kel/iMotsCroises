/* =========================
   Fingerprints

   SHA-256 in lowercase hex (docs/games-contract.md §4.3):
   - of a grid: its rows joined by "\n" (solutionHash);
   - of a word: "<id>|<across or down>|<line>|<rank>|<WORD>",
     line and rank from 0 (wordHashes).
   Web Crypto: secure context only (https, localhost).
========================= */

async function sha256(
  text: string
): Promise<string> {
  const digest =
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function gridHash(
  rows: string[]
): Promise<string> {
  return sha256(rows.join("\n"));
}

export function wordHash(
  id: string,
  direction: "across" | "down",
  line: number,
  rank: number,
  word: string
): Promise<string> {
  return sha256(`${id}|${direction}|${line}|${rank}|${word}`);
}
