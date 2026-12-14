const DAY_MS = 86_400_000;

/** Parse "YYYY-MM-DD" to a UTC-midnight Date, or null if not a real calendar date. */
export function parseDay(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const d = new Date(`${str}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== str) return null;
  return d;
}

export const toDay = (date) => (date ? new Date(date).toISOString().slice(0, 10) : null);

export function todayUTC() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

/** Whole days from a to b (b - a). */
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY_MS);

export const addDays = (date, n) => new Date(new Date(date).getTime() + n * DAY_MS);

/** Monday (UTC) of the week containing the date. */
export function weekStart(date) {
  const d = new Date(date);
  const dow = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow));
}
