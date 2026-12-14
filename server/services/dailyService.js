import { DailyMood } from '../models/DailyMood.js';
import { MenstrualPain } from '../models/MenstrualPain.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { addDays, parseDay, toDay, todayUTC } from '../utils/dates.js';
import { listCyclesWithMetrics } from './cycleService.js';
import { computePhaseModel, phaseForDate, isRecordedMenstruationDate } from './phaseService.js';

export const serializeMood = (m) => ({
  id: String(m._id),
  date: toDay(m.date),
  mood: m.mood,
  notes: m.notes || '',
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
});

export const serializePain = (p) => ({
  id: String(p._id),
  date: toDay(p.date),
  intensity: p.intensity,
  notes: p.notes || '',
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

function assertNotFutureDay(dateStr) {
  if (dateStr > toDay(todayUTC())) throw badRequest('The date cannot be in the future.');
}

/** Create or update the single mood entry for a date (one per user per day). */
export async function upsertMood(userId, { date, mood, notes }) {
  assertNotFutureDay(date);
  const day = parseDay(date);
  const existing = await DailyMood.findOne({ user: userId, date: day });
  if (existing) {
    existing.mood = mood;
    if (notes !== undefined) existing.notes = notes ?? '';
    await existing.save();
    return { doc: existing, created: false };
  }
  const doc = await DailyMood.create({ user: userId, date: day, mood, notes: notes ?? '' });
  return { doc, created: true };
}

export async function getOwnedMood(userId, id) {
  const doc = await DailyMood.findOne({ _id: id, user: userId });
  if (!doc) throw notFound('Mood entry not found.');
  return doc;
}

export async function updateMood(userId, id, body) {
  const doc = await getOwnedMood(userId, id);
  if (body.date !== undefined) {
    assertNotFutureDay(body.date);
    const day = parseDay(body.date);
    const clash = await DailyMood.findOne({ user: userId, date: day, _id: { $ne: doc._id } });
    if (clash) throw badRequest('You already have a mood entry for that date.');
    doc.date = day;
  }
  if (body.mood !== undefined) doc.mood = body.mood;
  if (body.notes !== undefined) doc.notes = body.notes ?? '';
  await doc.save();
  return doc;
}

/** Create or update the single pain entry for a date. Only allowed on recorded menstruation days. */
export async function upsertPain(userId, { date, intensity, notes }) {
  assertNotFutureDay(date);
  const { rowsAsc } = await listCyclesWithMetrics(userId);
  if (!isRecordedMenstruationDate(rowsAsc, date, toDay(todayUTC()))) {
    throw badRequest('Menstrual pain can only be recorded on days within a recorded period. Log or edit the period dates first if needed.');
  }
  const day = parseDay(date);
  const existing = await MenstrualPain.findOne({ user: userId, date: day });
  if (existing) {
    existing.intensity = intensity;
    if (notes !== undefined) existing.notes = notes ?? '';
    await existing.save();
    return { doc: existing, created: false };
  }
  const doc = await MenstrualPain.create({ user: userId, date: day, intensity, notes: notes ?? '' });
  return { doc, created: true };
}

export async function getOwnedPain(userId, id) {
  const doc = await MenstrualPain.findOne({ _id: id, user: userId });
  if (!doc) throw notFound('Pain entry not found.');
  return doc;
}

export async function updatePain(userId, id, body) {
  const doc = await getOwnedPain(userId, id);
  const targetDate = body.date !== undefined ? body.date : toDay(doc.date);
  assertNotFutureDay(targetDate);
  // Re-check menstruation membership for the target date. Existing history is
  // never deleted when period dates change; this only gates new/changed dates.
  const { rowsAsc } = await listCyclesWithMetrics(userId);
  if (!isRecordedMenstruationDate(rowsAsc, targetDate, toDay(todayUTC()))) {
    throw badRequest('Menstrual pain can only be recorded on days within a recorded period. Log or edit the period dates first if needed.');
  }
  if (body.date !== undefined) {
    const day = parseDay(body.date);
    const clash = await MenstrualPain.findOne({ user: userId, date: day, _id: { $ne: doc._id } });
    if (clash) throw badRequest('You already have a pain entry for that date.');
    doc.date = day;
  }
  if (body.intensity !== undefined) doc.intensity = body.intensity;
  if (body.notes !== undefined) doc.notes = body.notes ?? '';
  await doc.save();
  return doc;
}

export async function listMoods(userId, { from, to, page, limit }) {
  const filter = { user: userId };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = parseDay(from);
    if (to) filter.date.$lte = parseDay(to);
  }
  const [rows, total] = await Promise.all([
    DailyMood.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    DailyMood.countDocuments(filter),
  ]);
  return { rows: rows.map(serializeMood), total };
}

export async function listPain(userId, { from, to, page, limit }) {
  const filter = { user: userId };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = parseDay(from);
    if (to) filter.date.$lte = parseDay(to);
  }
  const [rows, total] = await Promise.all([
    MenstrualPain.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    MenstrualPain.countDocuments(filter),
  ]);
  return { rows: rows.map(serializePain), total };
}

/** Mood + pain maps for a calendar month, keyed by "YYYY-MM-DD". */
export async function calendarDayData(userId, year, month) {
  const start = new Date(Date.UTC(year, month, 1));
  const end = new Date(Date.UTC(year, month + 1, 0));
  const [moods, pains] = await Promise.all([
    DailyMood.find({ user: userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
    MenstrualPain.find({ user: userId, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
  ]);
  const moodByDate = {};
  for (const m of moods) moodByDate[toDay(m.date)] = serializeMood(m);
  const painByDate = {};
  for (const p of pains) painByDate[toDay(p.date)] = serializePain(p);
  return { moodByDate, painByDate };
}

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Pure mood aggregation over already-loaded rows. Shared by the authenticated
 * endpoint and the read-only demo layer so both derive identical analytics.
 */
export function moodAnalytics(rows, model, range) {
  const byMood = {};
  const byPhase = { menstruation: {}, follicular: {}, ovulation: {}, luteal: {}, unknown: {} };
  const byMonth = {};
  for (const r of rows) {
    const d = toDay(r.date);
    byMood[r.mood] = (byMood[r.mood] || 0) + 1;
    const p = phaseForDate(model, d);
    const phaseKey = p.phase || 'unknown';
    byPhase[phaseKey][r.mood] = (byPhase[phaseKey][r.mood] || 0) + 1;
    const month = d.slice(0, 7);
    (byMonth[month] ||= {})[r.mood] = ((byMonth[month] ||= {})[r.mood] || 0) + 1;
  }
  const distribution = Object.entries(byMood)
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count);
  const phaseDistribution = Object.entries(byPhase).map(([phase, counts]) => ({
    phase,
    total: Object.values(counts).reduce((s, n) => s + n, 0),
    distribution: Object.entries(counts)
      .map(([mood, count]) => ({ mood, count }))
      .sort((a, b) => b.count - a.count),
  }));
  const monthly = Object.entries(byMonth)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, counts]) => ({
      month,
      total: Object.values(counts).reduce((s, n) => s + n, 0),
      distribution: Object.entries(counts)
        .map(([mood, count]) => ({ mood, count }))
        .sort((a, b) => b.count - a.count),
    }));

  return {
    range,
    totalEntries: rows.length,
    mostFrequentMood: distribution.length ? distribution[0].mood : null,
    distribution,
    phaseDistribution,
    monthly,
    entries: rows.map(serializeMood),
    note: 'Counts include only days you recorded a mood. Mood patterns are descriptions of your entries only — they do not prove hormonal changes or diagnose mental health conditions.',
  };
}

/** Mood analytics: only dates with actual mood records are counted. */
export async function moodInsights(userId, { from, to, days }) {
  const end = to ? parseDay(to) : todayUTC();
  const start = from ? parseDay(from) : addDays(end, -(days ?? 90));
  const rows = await DailyMood.find({ user: userId, date: { $gte: start, $lte: end } }).sort({ date: 1 });
  const { rowsAsc } = await listCyclesWithMetrics(userId);
  const model = computePhaseModel(rowsAsc, toDay(todayUTC()));
  return moodAnalytics(rows, model, { from: toDay(start), to: toDay(end) });
}

/**
 * Pure pain aggregation over already-loaded rows. Shared by the authenticated
 * endpoint and the read-only demo layer. Missing days are never treated as zero.
 */
export function painAnalytics(rows, rowsAsc, range) {
  const intensities = rows.map((r) => r.intensity);
  const average = intensities.length ? round1(intensities.reduce((s, n) => s + n, 0) / intensities.length) : null;
  const maximum = intensities.length ? Math.max(...intensities) : null;
  const minimum = intensities.length ? Math.min(...intensities) : null;

  // Group by owning cycle (recorded period start) for per-cycle comparison.
  const byCycle = {};
  for (const r of rows) {
    const d = toDay(r.date);
    const owner = [...rowsAsc].reverse().find((c) => c.startDate <= d && d <= (c.endDate || d));
    const key = owner ? owner.startDate : 'outside-recorded-period';
    const bucket = (byCycle[key] ||= { cycleStartDate: key === 'outside-recorded-period' ? null : key, count: 0, total: 0, max: 0 });
    bucket.count += 1;
    bucket.total += r.intensity;
    bucket.max = Math.max(bucket.max, r.intensity);
  }
  const perCycle = Object.values(byCycle)
    .sort((a, b) => String(a.cycleStartDate).localeCompare(String(b.cycleStartDate)))
    .map((b) => ({ cycleStartDate: b.cycleStartDate, count: b.count, average: round1(b.total / b.count), max: b.max }));

  return {
    range,
    totalEntries: rows.length,
    averageIntensity: average,
    maxIntensity: maximum,
    minIntensity: minimum,
    trend: rows.map((r) => ({ date: toDay(r.date), intensity: r.intensity })),
    perCycle,
    note: 'Averages cover only days you recorded pain. Missing days are not counted as zero. Pain scores are self-reported observations and do not diagnose any medical condition.',
  };
}

/** Pain analytics: missing days are never treated as zero. */
export async function painInsights(userId, { from, to, days }) {
  const end = to ? parseDay(to) : todayUTC();
  const start = from ? parseDay(from) : addDays(end, -(days ?? 90));
  const rows = await MenstrualPain.find({ user: userId, date: { $gte: start, $lte: end } }).sort({ date: 1 });
  const { rowsAsc } = await listCyclesWithMetrics(userId);
  return painAnalytics(rows, rowsAsc, { from: toDay(start), to: toDay(end) });
}
