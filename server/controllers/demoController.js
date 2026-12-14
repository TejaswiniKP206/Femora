import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { addDays, parseDay, toDay, todayUTC } from '../utils/dates.js';
import { computePhaseModel, serializePhaseModel, buildCalendarMonth } from '../services/phaseService.js';
import { moodAnalytics, painAnalytics } from '../services/dailyService.js';
import { symptomAnalytics } from '../services/insightsService.js';
import {
  getDemoDataset,
  demoPostById,
  serializeDemoPost,
} from '../services/demo/demoDataset.js';
import { DEMO_DISCLOSURE } from '../services/demo/persona.js';

/**
 * Read-only demo API.
 *
 * Security model:
 *  - Mounted under /api/demo without `requireAuth`; handlers never read the
 *    session cookie, so a signed-in visitor cannot mix demo and real data.
 *  - Every handler is a GET except the session markers, which mutate nothing.
 *  - The data is generated in memory from seeded fixtures; no demo record is
 *    ever written to MongoDB, so demo traffic cannot alter a real account.
 *  - No credentials, secrets or user identifiers are accepted or returned.
 */

/** The demo dataset is anchored to today's UTC date and cached for the day. */
const dataset = () => getDemoDataset();

const paginate = (rows, page, limit) => rows.slice((page - 1) * limit, page * limit);

const pageOf = (q) => Number(q.page ?? 1);
const limitOf = (q, def = 20, max = 200) => Math.min(Number(q.limit ?? def), max);

const demoNote = (extra = {}) => ({
  isDemo: true,
  disclosure: DEMO_DISCLOSURE,
  readonly: true,
  ...extra,
});

/** Session descriptor: fictional profile, dataset depth and read-only notice. */
export const getSession = asyncHandler(async (req, res) => {
  const d = dataset();
  res.json({
    success: true,
    data: {
      user: d.profile,
      demo: demoNote(),
      dataset: {
        today: d.today,
        firstRecordedDate: d.cycleRows[0].startDate,
        monthsCovered: 12,
        cyclesRecorded: d.cycleRows.length,
        moodEntries: d.moods.length,
        symptomEntries: d.symptoms.length,
        painEntries: d.pains.length,
        communityPosts: d.posts.length,
        resources: d.resources.length,
        recommendations: d.recommendations.length,
        averageCycleLengthDays: d.stats.averageCycleLengthDays,
        variationDays: d.stats.variationDays,
      },
    },
  });
});

/** Entering the demo is a client-side session marker; nothing is stored server side. */
export const enterDemo = asyncHandler(async (_req, res) => {
  res.status(201).json({ success: true, data: { demo: demoNote(), message: 'Demo session started.' } });
});

/** Resetting simply discards any client-side demo state; fixtures are immutable. */
export const resetDemo = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { demo: demoNote(), message: 'Demo restored to its original seeded state.' } });
});

export const exitDemo = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { message: 'Demo session ended.' } });
});

// ---------------- cycles ----------------
export const listCycles = asyncHandler(async (req, res) => {
  const d = dataset();
  const { from, to, page = 1, limit = 10 } = req.query;
  let rows = [...d.cyclesAsc].reverse();
  if (from) rows = rows.filter((c) => c.startDate >= from);
  if (to) rows = rows.filter((c) => c.startDate <= to);
  const p = Number(page);
  const l = limitOf(req.query, 10, 200);
  res.json({
    success: true,
    data: { cycles: paginate(rows, p, l), stats: d.stats, demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

export const getPhases = asyncHandler(async (req, res) => {
  const d = dataset();
  const model = computePhaseModel(d.cyclesAsc, d.today);
  res.json({ success: true, data: { ...serializePhaseModel(model), demo: demoNote() } });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const d = dataset();
  const today = d.today;
  const [year, month] = req.query.month ? req.query.month.split('-').map(Number) : [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  const monthIndex = month - 1;
  const model = computePhaseModel(d.cyclesAsc, today);
  const days = buildCalendarMonth(model, year, monthIndex);
  const from = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
  const to = `${year}-${String(monthIndex + 1).padStart(2, '0')}-31`;
  const moodByDate = {};
  for (const m of d.moods) if (m.date >= from && m.date <= to) moodByDate[m.date] = serializeMood(m);
  const painByDate = {};
  for (const p of d.pains) if (p.date >= from && p.date <= to) painByDate[p.date] = serializePain(p);
  const enriched = days.map((day) => ({
    ...day,
    mood: moodByDate[day.date]?.mood ?? null,
    moodEntry: moodByDate[day.date] ?? null,
    pain: painByDate[day.date]?.intensity ?? null,
    painEntry: painByDate[day.date] ?? null,
    isToday: day.date === today,
  }));
  res.json({
    success: true,
    data: {
      month: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      days: enriched,
      phaseModel: serializePhaseModel(model),
      demo: demoNote(),
    },
  });
});

// ---------------- daily records ----------------
const serializeMood = (m) => ({ id: m.id, date: m.date, mood: m.mood, notes: m.notes, createdAt: m.createdAt, updatedAt: m.updatedAt });
const serializePain = (p) => ({ id: p.id, date: p.date, intensity: p.intensity, notes: p.notes, createdAt: p.createdAt, updatedAt: p.updatedAt });
const serializeSymptom = (s) => ({
  id: s.id,
  category: s.category,
  customName: s.customName,
  severity: s.severity,
  recordedAt: s.recordedAt,
  notes: s.notes,
  context: s.context,
});

export const listMoods = asyncHandler(async (req, res) => {
  const d = dataset();
  const p = pageOf(req.query);
  const l = limitOf(req.query);
  let rows = [...d.moods].reverse();
  if (req.query.from) rows = rows.filter((m) => m.date >= req.query.from);
  if (req.query.to) rows = rows.filter((m) => m.date <= req.query.to);
  res.json({
    success: true,
    data: { moods: paginate(rows, p, l).map(serializeMood), demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

export const listPain = asyncHandler(async (req, res) => {
  const d = dataset();
  const p = pageOf(req.query);
  const l = limitOf(req.query);
  let rows = [...d.pains].reverse();
  if (req.query.from) rows = rows.filter((x) => x.date >= req.query.from);
  if (req.query.to) rows = rows.filter((x) => x.date <= req.query.to);
  res.json({
    success: true,
    data: { pain: paginate(rows, p, l).map(serializePain), demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

export const listSymptoms = asyncHandler(async (req, res) => {
  const d = dataset();
  const p = pageOf(req.query);
  const l = limitOf(req.query);
  let rows = [...d.symptoms].reverse();
  if (req.query.category) rows = rows.filter((s) => s.category === req.query.category);
  if (req.query.from) rows = rows.filter((s) => s.recordedAt.slice(0, 10) >= req.query.from);
  if (req.query.to) rows = rows.filter((s) => s.recordedAt.slice(0, 10) <= req.query.to);
  res.json({
    success: true,
    data: { symptoms: paginate(rows, p, l).map(serializeSymptom), demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

// ---------------- insights ----------------
export const cycleInsightsHandler = asyncHandler(async (req, res) => {
  const d = dataset();
  const months = Number(req.query.months ?? 12);
  const since = toDay(addDays(parseDay(d.today), -Math.round(months * 30.4375)));
  const cycles = d.cyclesAsc.filter((c) => c.startDate >= since);
  res.json({
    success: true,
    data: {
      months,
      stats: d.stats,
      cycles,
      lengthSeries: cycles.filter((c) => c.cycleLengthDays !== null).map((c) => ({ startDate: c.startDate, cycleLengthDays: c.cycleLengthDays })),
      periodSeries: cycles.filter((c) => c.periodDays !== null).map((c) => ({ startDate: c.startDate, periodDays: c.periodDays })),
      demo: demoNote(),
    },
  });
});

export const symptomInsightsHandler = asyncHandler(async (req, res) => {
  const d = dataset();
  const days = Number(req.query.days ?? 90);
  const end = addDays(parseDay(d.today), 1);
  const start = addDays(end, -days);
  const rows = d.symptoms.filter((s) => s.recordedAt >= start.toISOString().slice(0, 10) && s.recordedAt < end.toISOString().slice(0, 10));
  res.json({
    success: true,
    data: { ...symptomAnalytics(rows, d.cyclesAsc, { from: toDay(start), to: toDay(addDays(end, -1)) }), demo: demoNote() },
  });
});

export const moodInsightsHandler = asyncHandler(async (req, res) => {
  const d = dataset();
  const days = Number(req.query.days ?? 90);
  const end = parseDay(d.today);
  const start = addDays(end, -days);
  const rows = d.moods.filter((m) => m.date >= toDay(start) && m.date <= d.today);
  const model = computePhaseModel(d.cyclesAsc, d.today);
  res.json({ success: true, data: { ...moodAnalytics(rows, model, { from: toDay(start), to: d.today }), demo: demoNote() } });
});

export const painInsightsHandler = asyncHandler(async (req, res) => {
  const d = dataset();
  const days = Number(req.query.days ?? 365);
  const end = parseDay(d.today);
  const start = addDays(end, -days);
  const rows = d.pains.filter((p) => p.date >= toDay(start) && p.date <= d.today);
  res.json({ success: true, data: { ...painAnalytics(rows, d.cyclesAsc, { from: toDay(start), to: d.today }), demo: demoNote() } });
});

// ---------------- dashboard ----------------
export const dashboardSummary = asyncHandler(async (req, res) => {
  const d = dataset();
  const model = computePhaseModel(d.cyclesAsc, d.today);
  const moodStats = moodAnalytics(
    d.moods.filter((m) => m.date >= toDay(addDays(parseDay(d.today), -90))),
    model,
    { from: toDay(addDays(parseDay(d.today), -90)), to: d.today }
  );
  const painStats = painAnalytics(d.pains, d.cyclesAsc, { from: toDay(addDays(parseDay(d.today), -365)), to: d.today });
  const recentSymptoms = [...d.symptoms].reverse().slice(0, 5).map(serializeSymptom);

  res.json({
    success: true,
    data: {
      hasCycleData: true,
      hasSymptomData: true,
      hasMoodData: true,
      hasPainData: true,
      cycleStats: d.stats,
      phaseModel: serializePhaseModel(model),
      moodStats,
      painStats,
      recentMoods: [...d.moods].reverse().slice(0, 5).map(serializeMood),
      recentPain: [...d.pains].reverse().slice(0, 5).map(serializePain),
      cycleChart: d.cyclesAsc
        .filter((c) => c.cycleLengthDays !== null)
        .slice(-12)
        .map((c) => ({ startDate: c.startDate, cycleLengthDays: c.cycleLengthDays })),
      recentSymptoms,
      symptomSummary: symptomSummary(d),
      recentActivity: [],
      suggestions: d.recommendations.slice(0, 3),
      resources: d.resources.slice(0, 3),
      history: {
        cyclesRecorded: d.cycleRows.length,
        moodEntries: d.moods.length,
        symptomEntries: d.symptoms.length,
        painEntries: d.pains.length,
        firstRecordedDate: d.cycleRows[0].startDate,
        monthsCovered: 12,
      },
      demo: demoNote(),
    },
  });
});

function symptomSummary(d) {
  const since = toDay(addDays(parseDay(d.today), -30));
  const counts = {};
  for (const s of d.symptoms) {
    if (s.recordedAt.slice(0, 10) < since) continue;
    const key = counts[s.category] ||= { category: s.category, count: 0, total: 0 };
    key.count += 1;
    key.total += s.severity;
  }
  return Object.values(counts)
    .map((c) => ({ category: c.category, count: c.count, averageSeverity: Math.round((c.total / c.count) * 10) / 10 }))
    .sort((a, b) => b.count - a.count);
}

// ---------------- content ----------------
export const listRecommendations = asyncHandler(async (req, res) => {
  const d = dataset();
  res.json({
    success: true,
    data: {
      recommendations: d.recommendations,
      dismissedCount: 0,
      note: 'General educational wellness suggestions matched to this fictional profile by the same rule engine used for real accounts. Not medical advice, not a treatment plan.',
      demo: demoNote(),
    },
  });
});

export const myRecommendations = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { recommendations: [], note: 'Saved suggestions are disabled in demo mode.', demo: demoNote() } });
});

export const listResources = asyncHandler(async (req, res) => {
  const d = dataset();
  const q = (req.query.q || '').toLowerCase();
  const category = req.query.category;
  const p = pageOf(req.query);
  const l = limitOf(req.query, 12, 100);
  let rows = d.resources;
  if (category) rows = rows.filter((r) => r.category === category);
  if (q) rows = rows.filter((r) => `${r.title} ${r.summary} ${r.tags.join(' ')}`.toLowerCase().includes(q));
  res.json({
    success: true,
    data: { resources: paginate(rows, p, l), demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

export const resourceCategories = asyncHandler(async (_req, res) => {
  const d = dataset();
  const { RESOURCE_CATEGORIES } = await import('../models/EducationalResource.js');
  res.json({
    success: true,
    data: {
      categories: RESOURCE_CATEGORIES.map((c) => ({ ...c, count: d.resources.filter((r) => r.category === c.id).length })),
      demo: demoNote(),
    },
  });
});

export const getResource = asyncHandler(async (req, res) => {
  const d = dataset();
  const r = d.resources.find((x) => x.id === req.params.id);
  if (!r) throw notFound('Resource not found in the demo dataset.');
  res.json({ success: true, data: { resource: r, demo: demoNote() } });
});

export const myBookmarks = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { resources: [], demo: demoNote() } });
});

// ---------------- community ----------------
export const listPosts = asyncHandler(async (req, res) => {
  const d = dataset();
  const q = (req.query.q || '').toLowerCase();
  const p = pageOf(req.query);
  const l = limitOf(req.query, 10, 50);
  let rows = [...d.posts].sort((a, b) => b.createdAt - a.createdAt);
  if (req.query.mine === 'true') rows = [];
  if (q) rows = rows.filter((post) => `${post.content} ${post.author} ${post.tags.join(' ')}`.toLowerCase().includes(q));
  res.json({
    success: true,
    data: { posts: paginate(rows, p, l).map((post) => serializeDemoPost(post, d)), demo: demoNote() },
    meta: { page: p, limit: l, total: rows.length },
  });
});

export const getPost = asyncHandler(async (req, res) => {
  const d = dataset();
  const found = demoPostById(d, req.params.id);
  if (!found) throw notFound('Post not found in the demo dataset.');
  res.json({ success: true, data: { ...found, demo: demoNote() } });
});

// ---------------- telehealth ----------------
export const listProviders = asyncHandler(async (req, res) => {
  const d = dataset();
  res.json({ success: true, data: { ...d.telehealth, demo: demoNote() } });
});

// ---------------- guard for anything else ----------------
export const notSupported = asyncHandler(async (_req, _res) => {
  throw badRequest('That action is not available in demo mode. The demo is read-only.');
});

export { todayUTC };
