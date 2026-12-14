import { makeRng, intBetween } from './random.js';

/**
 * Deterministic rolling 12-month PCOS cycle history.
 *
 * Anchoring: the newest recorded period starts a fixed short interval before
 * "today", and the series extends roughly a year into the past. Dates are
 * derived from the supplied `today`, never hardcoded, so the dataset stays valid
 * whenever the application is used, and every value comes from a fixed seed so
 * results are identical across sessions and refreshes.
 *
 * Deliberately irregular (PCOS-typical): cycle lengths wander between ~27 and
 * ~46 days with no repeating pattern, plus one long gap so the history shows
 * realistic variability rather than a textbook 28-day rhythm.
 */

const DAY_MS = 86_400_000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY_MS);

export const CYCLE_COUNT = 11;

/** Cycle lengths from oldest to newest. Seeded, irregular, never two near-identical in a row. */
function cycleLengths(rng, count) {
  const lengths = [];
  let previous = 0;
  for (let i = 0; i < count; i += 1) {
    let next = intBetween(rng, 27, 45);
    // One realistic long gap mid-year (PCOS-typical). It is never turned into a
    // confirmed period — the gap simply exists between two recorded starts.
    if (i === Math.floor(count / 2) - 1) next = 52;
    while (Math.abs(next - previous) < 3) next = intBetween(rng, 27, 45);
    lengths.push(next);
    previous = next;
  }
  return lengths;
}

/**
 * Build the raw cycle history.
 * @param {string} todayISO "YYYY-MM-DD"
 */
export function buildCycleHistory(todayISO) {
  const rng = makeRng(20260214);
  const today = new Date(`${todayISO}T00:00:00Z`);
  const lengths = cycleLengths(rng, CYCLE_COUNT - 1);

  // The current period began 8 days before "today": a recently finished period
  // in an ongoing cycle, so the app can show a current phase today.
  const newestStart = addDays(today, -8);

  const starts = [newestStart];
  for (let i = lengths.length - 1; i >= 0; i -= 1) {
    starts.unshift(addDays(starts[0], -lengths[i]));
  }

  const cycles = starts.map((start, index) => {
    const periodDays = intBetween(rng, 3, 6);
    const end = addDays(start, periodDays - 1);
    const flowRoll = rng();
    const flow = flowRoll < 0.2 ? 'light' : flowRoll < 0.82 ? 'medium' : 'heavy';
    const crampsRoll = rng();
    const cramps = crampsRoll < 0.14 ? 'none' : crampsRoll < 0.55 ? 'mild' : crampsRoll < 0.9 ? 'moderate' : 'severe';
    return {
      index,
      startDate: iso(start),
      endDate: iso(end),
      periodDays,
      flow,
      cramps,
      isNewest: index === starts.length - 1,
      notes: '',
    };
  });

  return { cycles, firstStart: cycles[0].startDate, lastStart: cycles[cycles.length - 1].startDate };
}

/** The cycle record that owns a date (last start on or before the date). */
export function owningCycle(cycles, dateISO) {
  let owner = null;
  for (const c of cycles) if (c.startDate <= dateISO) owner = c;
  return owner;
}

export function inPeriod(cycles, dateISO) {
  return cycles.some((c) => dateISO >= c.startDate && dateISO <= c.endDate);
}

/** Average of measured cycle lengths (excludes the newest, unmeasured cycle). */
export function averageCycleLength(cycles) {
  const lengths = [];
  for (let i = 0; i < cycles.length - 1; i += 1) {
    lengths.push(Math.round((Date.parse(`${cycles[i + 1].startDate}T00:00:00Z`) - Date.parse(`${cycles[i].startDate}T00:00:00Z`)) / DAY_MS));
  }
  return lengths.length ? lengths.reduce((s, n) => s + n, 0) / lengths.length : 28;
}

/**
 * Approximate phase for a date, using the same convention as the app's phase
 * engine (ovulation = next expected start − 14 days). This is only used to
 * shape plausible sample entries; the API still computes the real phase model
 * from the seeded records.
 */
export function phaseForKey(cycles, dateISO, avgLength) {
  if (inPeriod(cycles, dateISO)) return 'menstruation';
  const owner = owningCycle(cycles, dateISO);
  if (!owner) return 'follicular';
  const nextStart = owner.isNewest
    ? iso(addDays(new Date(`${owner.startDate}T00:00:00Z`), Math.round(avgLength)))
    : cycles[owner.index + 1].startDate;
  const ovulation = iso(addDays(new Date(`${nextStart}T00:00:00Z`), -14));
  const fertileStart = iso(addDays(new Date(`${ovulation}T00:00:00Z`), -5));
  if (dateISO >= fertileStart && dateISO <= ovulation) return 'ovulation';
  if (dateISO > ovulation) return 'luteal';
  return 'follicular';
}

export { addDays, iso };
