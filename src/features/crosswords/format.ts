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
