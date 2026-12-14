import { CycleRecord } from '../models/CycleRecord.js';
import { SymptomRecord } from '../models/SymptomRecord.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { addDays, parseDay } from '../utils/dates.js';
import * as cycles from '../services/cycleService.js';
import { toggleCycleDay } from '../services/cycleDayService.js';
import { serializeSymptom } from '../services/insightsService.js';
import * as daily from '../services/dailyService.js';
import { DailyMood } from '../models/DailyMood.js';
import { MenstrualPain } from '../models/MenstrualPain.js';
import { computePhaseModel, serializePhaseModel, buildCalendarMonth } from '../services/phaseService.js';
import { toDay, todayUTC } from '../utils/dates.js';

// ---------------- cycles ----------------
export const listCycles = asyncHandler(async (req, res) => {
  const { from, to, page, limit } = req.valid.query;
  const { rowsAsc, stats } = await cycles.listCyclesWithMetrics(req.user._id, { from, to });
  const rowsDesc = [...rowsAsc].reverse();
  const start = (page - 1) * limit;
  res.json({
    success: true,
    data: { cycles: rowsDesc.slice(start, start + limit), stats },
    meta: { page, limit, total: rowsDesc.length },
  });
});

export const createCycle = asyncHandler(async (req, res) => {
  const doc = await cycles.createCycle(req.user._id, req.valid.body);
  res.status(201).json({ success: true, data: { cycle: cycles.serializeCycle(doc) } });
});

export const toggleCycleDayHandler = asyncHandler(async (req, res) => {
  const result = await toggleCycleDay(req.user._id, req.valid.body.date);
  res.json({ success: true, data: result });
});

export const getCycle = asyncHandler(async (req, res) => {
  const doc = await cycles.getOwnedCycle(req.user._id, req.valid.params.id);
  res.json({ success: true, data: { cycle: cycles.serializeCycle(doc) } });
});

export const updateCycle = asyncHandler(async (req, res) => {
  const doc = await cycles.updateCycle(req.user._id, req.valid.params.id, req.valid.body);
  res.json({ success: true, data: { cycle: cycles.serializeCycle(doc) } });
});

export const deleteCycle = asyncHandler(async (req, res) => {
  const r = await CycleRecord.deleteOne({ _id: req.valid.params.id, user: req.user._id });
  if (!r.deletedCount) throw notFound('Cycle record not found.');
  res.json({ success: true, data: { message: 'Cycle record deleted.' } });
});

// ---------------- symptoms ----------------
export const listSymptoms = asyncHandler(async (req, res) => {
  const { from, to, category, page, limit } = req.valid.query;
  const filter = { user: req.user._id };
  if (category) filter.category = category;
  if (from || to) {
    filter.recordedAt = {};
    if (from) filter.recordedAt.$gte = parseDay(from);
    if (to) filter.recordedAt.$lt = addDays(parseDay(to), 1);
  }
  const [rows, total] = await Promise.all([
    SymptomRecord.find(filter).sort({ recordedAt: -1 }).skip((page - 1) * limit).limit(limit),
    SymptomRecord.countDocuments(filter),
  ]);
  res.json({ success: true, data: { symptoms: rows.map(serializeSymptom) }, meta: { page, limit, total } });
});

// Small tolerance for clock skew between browser and server.
function assertNotFuture(date) {
  if (date && date.getTime() > Date.now() + 5 * 60 * 1000) throw badRequest('The date and time cannot be in the future.');
}

export const createSymptom = asyncHandler(async (req, res) => {
  const b = req.valid.body;
  assertNotFuture(b.recordedAt);
  const doc = await SymptomRecord.create({ ...b, user: req.user._id });
  res.status(201).json({ success: true, data: { symptom: serializeSymptom(doc) } });
});

export const getSymptom = asyncHandler(async (req, res) => {
  const doc = await SymptomRecord.findOne({ _id: req.valid.params.id, user: req.user._id });
  if (!doc) throw notFound('Symptom record not found.');
  res.json({ success: true, data: { symptom: serializeSymptom(doc) } });
});

export const updateSymptom = asyncHandler(async (req, res) => {
  const doc = await SymptomRecord.findOne({ _id: req.valid.params.id, user: req.user._id });
  if (!doc) throw notFound('Symptom record not found.');
  const b = req.valid.body;
  assertNotFuture(b.recordedAt);
  for (const k of ['category', 'customName', 'severity', 'recordedAt', 'notes']) if (k in b) doc[k] = b[k];
  if (doc.category !== 'other') doc.customName = '';
  if (b.context) {
    doc.context.sleepQuality = b.context.sleepQuality ?? null;
    doc.context.stressLevel = b.context.stressLevel ?? null;
  }
  await doc.save();
  res.json({ success: true, data: { symptom: serializeSymptom(doc) } });
});

export const deleteSymptom = asyncHandler(async (req, res) => {
  const r = await SymptomRecord.deleteOne({ _id: req.valid.params.id, user: req.user._id });
  if (!r.deletedCount) throw notFound('Symptom record not found.');
  res.json({ success: true, data: { message: 'Symptom record deleted.' } });
});

// ---------------- cycle phases & calendar ----------------
export const getPhases = asyncHandler(async (req, res) => {
  const { rowsAsc } = await cycles.listCyclesWithMetrics(req.user._id);
  const model = computePhaseModel(rowsAsc, toDay(todayUTC()));
  res.json({ success: true, data: serializePhaseModel(model) });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const monthParam = req.valid.query.month;
  const today = todayUTC();
  const [year, month] = monthParam
    ? monthParam.split('-').map(Number)
    : [today.getUTCFullYear(), today.getUTCMonth()];
  const monthIndex = month - 1;
  const { rowsAsc } = await cycles.listCyclesWithMetrics(req.user._id);
  const model = computePhaseModel(rowsAsc, toDay(todayUTC()));
  const days = buildCalendarMonth(model, year, monthIndex);
  const { moodByDate, painByDate } = await daily.calendarDayData(req.user._id, year, monthIndex);
  const enriched = days.map((d) => ({
    ...d,
    mood: moodByDate[d.date]?.mood ?? null,
    moodEntry: moodByDate[d.date] ?? null,
    pain: painByDate[d.date]?.intensity ?? null,
    painEntry: painByDate[d.date] ?? null,
    isToday: d.date === toDay(todayUTC()),
  }));
  res.json({
    success: true,
    data: {
      month: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      days: enriched,
      phaseModel: serializePhaseModel(model),
    },
  });
});

// ---------------- daily moods ----------------
export const listMoods = asyncHandler(async (req, res) => {
  const { from, to, page, limit } = req.valid.query;
  const { rows, total } = await daily.listMoods(req.user._id, { from, to, page, limit });
  res.json({ success: true, data: { moods: rows }, meta: { page, limit, total } });
});

export const createMood = asyncHandler(async (req, res) => {
  const { doc, created } = await daily.upsertMood(req.user._id, req.valid.body);
  res.status(created ? 201 : 200).json({ success: true, data: { mood: daily.serializeMood(doc) } });
});

export const getMood = asyncHandler(async (req, res) => {
  const doc = await daily.getOwnedMood(req.user._id, req.valid.params.id);
  res.json({ success: true, data: { mood: daily.serializeMood(doc) } });
});

export const updateMood = asyncHandler(async (req, res) => {
  const doc = await daily.updateMood(req.user._id, req.valid.params.id, req.valid.body);
  res.json({ success: true, data: { mood: daily.serializeMood(doc) } });
});

export const deleteMood = asyncHandler(async (req, res) => {
  const r = await DailyMood.deleteOne({ _id: req.valid.params.id, user: req.user._id });
  if (!r.deletedCount) throw notFound('Mood entry not found.');
  res.json({ success: true, data: { message: 'Mood entry deleted.' } });
});

// ---------------- menstrual pain ----------------
export const listPain = asyncHandler(async (req, res) => {
  const { from, to, page, limit } = req.valid.query;
  const { rows, total } = await daily.listPain(req.user._id, { from, to, page, limit });
  res.json({ success: true, data: { pain: rows }, meta: { page, limit, total } });
});

export const createPain = asyncHandler(async (req, res) => {
  const { doc, created } = await daily.upsertPain(req.user._id, req.valid.body);
  res.status(created ? 201 : 200).json({ success: true, data: { pain: daily.serializePain(doc) } });
});

export const getPain = asyncHandler(async (req, res) => {
  const doc = await daily.getOwnedPain(req.user._id, req.valid.params.id);
  res.json({ success: true, data: { pain: daily.serializePain(doc) } });
});

export const updatePain = asyncHandler(async (req, res) => {
  const doc = await daily.updatePain(req.user._id, req.valid.params.id, req.valid.body);
  res.json({ success: true, data: { pain: daily.serializePain(doc) } });
});

export const deletePain = asyncHandler(async (req, res) => {
  const r = await MenstrualPain.deleteOne({ _id: req.valid.params.id, user: req.user._id });
  if (!r.deletedCount) throw notFound('Pain entry not found.');
  res.json({ success: true, data: { message: 'Pain entry deleted.' } });
});
