/* =========================
   Dates of the crosswords

   Issue dates are AAAA-MM-JJ; "today" is the calendar day in
   Zurich, the one of the solution rule
   (docs/games-contract.md §4.7).
========================= */

/* AAAA-MM-JJ of today in Zurich. */
export function zurichToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

const dayFormat =
  new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const dayYearFormat =
  new Intl.DateTimeFormat("fr-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/* AAAA-MM-JJ of the day `days` after `date`. */
export function addDays(
  date: string,
  days: number
): string {
  const [year, month, day] =
    date.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/* « Jeudi 3 décembre », with the year when it is not the one of today. */
export function dayTitle(
  date: string,
  today: string
): string {
  const [year, month, day] =
    date.split("-").map(Number);

  const format =
    date.slice(0, 4) === today.slice(0, 4)
      ? dayFormat
      : dayYearFormat;

  const text =
    format.format(new Date(Date.UTC(year, month - 1, day)));

  return text.charAt(0).toUpperCase() + text.slice(1);
}
