import { CycleRecord } from '../models/CycleRecord.js';
import { AppError, conflict, notFound, badRequest } from '../utils/AppError.js';
import { addDays, daysBetween, parseDay, toDay, todayUTC } from '../utils/dates.js';

const MAX_PERIOD_DAYS = 30;
const TYPICAL_RANGE = [21, 35];

export const serializeCycle = (c, extra = {}) => ({
  id: String(c._id),
  startDate: toDay(c.startDate),
  endDate: toDay(c.endDate),
  periodDays: c.endDate ? daysBetween(c.startDate, c.endDate) + 1 : null,
  flow: c.flow ?? null,
  cramps: c.cramps ?? null,
  notes: c.notes || '',
  createdAt: c.createdAt,
  ...extra,
});

/** Validates and normalises dates; throws AppError on impossible ranges. */
export function normaliseDates({ startDate, endDate }) {
  const today = todayUTC();
  const start = parseDay(startDate);
  const end = endDate ? parseDay(endDate) : null;
  if (!start) throw badRequest('Start date is not a valid date.');
  if (start > today) throw badRequest('Start date cannot be in the future.');
  if (end) {
    if (end < start) throw badRequest('End date cannot be before the start date.');
    if (end > today) throw badRequest('End date cannot be in the future.');
    if (daysBetween(start, end) + 1 > MAX_PERIOD_DAYS) {
      throw badRequest(`A period longer than ${MAX_PERIOD_DAYS} days looks like a mistake. Please check the dates.`);
    }
  }
  return { start, end };
}

async function assertNoOverlap(userId, start, end, excludeId) {
  const effectiveEnd = end ?? start;
  const filter = { user: userId, startDate: { $lte: effectiveEnd } };
  if (excludeId) filter._id = { $ne: excludeId };
  const candidates = await CycleRecord.find(filter).sort({ startDate: -1 }).limit(3);
  for (const c of candidates) {
    if (c.startDate.getTime() === start.getTime()) throw conflict('A period starting on that date is already recorded.');
    const cEnd = c.endDate ?? c.startDate;
    if (cEnd >= start) throw conflict('These dates overlap a period you have already recorded.');
  }
  // A later record that starts inside this range also overlaps.
  const later = await CycleRecord.findOne({
    user: userId,
    startDate: { $gt: start, $lte: effectiveEnd },
    ...(excludeId && { _id: { $ne: excludeId } }),
  });
  if (later) throw conflict('These dates overlap a period you have already recorded.');
}

export async function createCycle(userId, body) {
  const { start, end } = normaliseDates(body);
  await assertNoOverlap(userId, start, end);
  const doc = await CycleRecord.create({
    user: userId,
    startDate: start,
    endDate: end,
    flow: body.flow ?? null,
    cramps: body.cramps ?? null,
    notes: body.notes ?? '',
  });
  return doc;
}

export async function updateCycle(userId, id, body) {
  const doc = await CycleRecord.findOne({ _id: id, user: userId });
  if (!doc) throw notFound('Cycle record not found.');
  const startDate = body.startDate ?? toDay(doc.startDate);
  const endDate = 'endDate' in body ? body.endDate : toDay(doc.endDate);
  const { start, end } = normaliseDates({ startDate, endDate });
  await assertNoOverlap(userId, start, end, doc._id);
  doc.startDate = start;
  doc.endDate = end;
  for (const k of ['flow', 'cramps', 'notes']) if (k in body) doc[k] = body[k] ?? (k === 'notes' ? '' : null);
  await doc.save();
  return doc;
}

export async function getOwnedCycle(userId, id) {
  const doc = await CycleRecord.findOne({ _id: id, user: userId });
  if (!doc) throw notFound('Cycle record not found.');
  return doc;
}

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

/**
 * Cycle length for record i = days from its start to the next recorded start.
 * The most recent record has no length (the next period has not been recorded).
 */
export function withCycleLengths(cyclesAsc) {
  return cyclesAsc.map((c, i) => {
    const next = cyclesAsc[i + 1];
    return serializeCycle(c, { cycleLengthDays: next ? daysBetween(c.startDate, next.startDate) : null });
  });
}

export function computeStats(serializedAsc) {
  const lengths = serializedAsc.map((c) => c.cycleLengthDays).filter((n) => n !== null);
  const periods = serializedAsc.map((c) => c.periodDays).filter((n) => n !== null);
  const last = serializedAsc[serializedAsc.length - 1] ?? null;

  const cycleLengthIsDefault = lengths.length === 0 && serializedAsc.length === 1;
  const periodLengthIsDefault = periods.length === 0 && serializedAsc.length > 0;
  const stats = {
    recordedPeriods: serializedAsc.length,
    measuredCycles: lengths.length,
    lastPeriod: last && { id: last.id, startDate: last.startDate, endDate: last.endDate, periodDays: last.periodDays },
    lastCycleLengthDays: lengths.length ? lengths[lengths.length - 1] : null,
    averageCycleLengthDays: lengths.length ? Math.round(mean(lengths) * 10) / 10 : cycleLengthIsDefault ? 28 : null,
    cycleLengthIsDefault,
    shortestCycleDays: lengths.length ? Math.min(...lengths) : null,
    longestCycleDays: lengths.length ? Math.max(...lengths) : null,
    variationDays: lengths.length >= 2 ? Math.max(...lengths) - Math.min(...lengths) : null,
    averagePeriodDays: periods.length ? Math.round(mean(periods) * 10) / 10 : periodLengthIsDefault ? 5 : null,
    periodLengthIsDefault,
    observations: [],
    estimate: null,
    sufficientData: lengths.length >= 1 || serializedAsc.length === 1,
  };

  if (lengths.length >= 2) {
    stats.observations.push(
      `Your recorded cycle lengths range from ${stats.shortestCycleDays} to ${stats.longestCycleDays} days (a spread of ${stats.variationDays} days).`
    );
    const outside = lengths.filter((n) => n < TYPICAL_RANGE[0] || n > TYPICAL_RANGE[1]).length;
    if (outside > 0) {
      stats.observations.push(
        `${outside} of ${lengths.length} recorded cycles fall outside ${TYPICAL_RANGE[0]}–${TYPICAL_RANGE[1]} days, a range often cited for typical adult cycles. This is a description of your entries only — it does not indicate a cause or a diagnosis. Consider sharing your records with a healthcare professional if you are concerned.`
      );
    }
  }

  if ((lengths.length >= 1 || (serializedAsc.length === 1 && last)) && last) {
    const recent = lengths.slice(-6);
    const fallback = recent.length === 0;
    const avg = fallback ? 28 : Math.round(mean(recent));
    stats.estimate = {
      isEstimate: true,
      nextPeriodStartDate: toDay(addDays(parseDay(last.startDate), avg)),
      earliestDate: toDay(addDays(parseDay(last.startDate), fallback ? avg : Math.min(...recent))),
      latestDate: toDay(addDays(parseDay(last.startDate), fallback ? avg : Math.max(...recent))),
      basedOnCycles: recent.length,
      variabilityDays: fallback || recent.length < 2 ? 0 : Math.ceil((Math.max(...recent) - Math.min(...recent)) / 2),
      confidence: fallback ? 'low' : recent.length < 2 ? 'moderate' : (Math.max(...recent) - Math.min(...recent)) >= 8 ? 'low' : (Math.max(...recent) - Math.min(...recent)) >= 5 ? 'moderate' : 'high',
      caveat:
        'This is a rough estimate from your own past entries. Cycles can vary, so it may be inaccurate. It does not indicate ovulation, fertility or any medical condition.',
    };
  }
  return stats;
}

export async function listCyclesWithMetrics(userId, { from, to } = {}) {
  // Always compute lengths from the full history, then filter the view.
  const all = await CycleRecord.find({ user: userId }).sort({ startDate: 1 });
  let rows = withCycleLengths(all);
  if (from) rows = rows.filter((r) => r.startDate >= from);
  if (to) rows = rows.filter((r) => r.startDate <= to);
  return { rowsAsc: rows, stats: computeStats(withCycleLengths(all)) };
}

export { AppError };
