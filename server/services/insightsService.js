import { SymptomRecord } from '../models/SymptomRecord.js';
import { addDays, parseDay, toDay, todayUTC, weekStart } from '../utils/dates.js';
import { listCyclesWithMetrics } from './cycleService.js';

export const serializeSymptom = (s) => ({
  id: String(s._id),
  category: s.category,
  customName: s.customName || '',
  severity: s.severity,
  recordedAt: s.recordedAt.toISOString(),
  notes: s.notes || '',
  context: { sleepQuality: s.context?.sleepQuality ?? null, stressLevel: s.context?.stressLevel ?? null },
});

export async function cycleInsights(userId, months) {
  const since = toDay(addDays(todayUTC(), -Math.round(months * 30.4375)));
  const { rowsAsc, stats } = await listCyclesWithMetrics(userId);
  const cycles = rowsAsc.filter((r) => r.startDate >= since);
  return {
    months,
    stats,
    cycles,
    lengthSeries: cycles.filter((c) => c.cycleLengthDays !== null).map((c) => ({ startDate: c.startDate, cycleLengthDays: c.cycleLengthDays })),
    periodSeries: cycles.filter((c) => c.periodDays !== null).map((c) => ({ startDate: c.startDate, periodDays: c.periodDays })),
  };
}

/**
 * Pure symptom aggregation over already-loaded rows. Shared by the
 * authenticated endpoint and the read-only demo layer.
 */
export function symptomAnalytics(rows, rowsAsc, range) {
  const byCategory = {};
  const weekly = {};
  for (const r of rows) {
    const key = r.category === 'other' && r.customName ? 'other' : r.category;
    const cat = (byCategory[key] ||= { category: key, count: 0, totalSeverity: 0 });
    cat.count += 1;
    cat.totalSeverity += r.severity;
    const wk = toDay(weekStart(r.recordedAt));
    const w = ((weekly[wk] ||= { weekStart: wk, _n: {}, _s: {} }));
    w._n[key] = (w._n[key] || 0) + 1;
    w._s[key] = (w._s[key] || 0) + r.severity;
  }

  const weeklySeverity = Object.values(weekly)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .map((w) => {
      const row = { weekStart: w.weekStart };
      for (const k of Object.keys(w._n)) row[k] = Math.round((w._s[k] / w._n[k]) * 10) / 10;
      return row;
    });

  return {
    range,
    totalEntries: rows.length,
    frequency: Object.values(byCategory)
      .map((c) => ({ category: c.category, count: c.count, averageSeverity: Math.round((c.totalSeverity / c.count) * 10) / 10 }))
      .sort((a, b) => b.count - a.count),
    weeklySeverity,
    periodStarts: rowsAsc.filter((c) => c.startDate >= range.from && c.startDate <= range.to).map((c) => c.startDate),
    note: 'Self-reported observations. Patterns shown here do not establish that one thing causes another.',
  };
}

export async function symptomInsights(userId, { from, to, days }) {
  const end = to ? addDays(parseDay(to), 1) : addDays(todayUTC(), 1);
  const start = from ? parseDay(from) : addDays(end, -days);
  const rows = await SymptomRecord.find({ user: userId, recordedAt: { $gte: start, $lt: end } }).sort({ recordedAt: 1 });
  const { rowsAsc } = await listCyclesWithMetrics(userId);
  return symptomAnalytics(rows, rowsAsc, { from: toDay(start), to: toDay(addDays(end, -1)) });
}
