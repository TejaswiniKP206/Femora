import { CycleRecord } from '../models/CycleRecord.js';
import { badRequest } from '../utils/AppError.js';
import { addDays, daysBetween, parseDay, toDay, todayUTC } from '../utils/dates.js';

const MAX_PERIOD_DAYS = 30;
const todayString = () => toDay(todayUTC());

/** Pure range operation used by the persistence service and unit tests. */
export function togglePeriodDay(periods, date, today = todayString()) {
  const ranges = periods.map((period) => ({ ...period, endDate: period.endDate || today }));
  const existing = ranges.find((period) => period.startDate <= date && date <= period.endDate);
  if (existing) {
    const result = ranges.filter((period) => period !== existing);
    if (existing.startDate < date) result.push({ ...existing, endDate: toDay(addDays(parseDay(date), -1)) });
    if (date < existing.endDate) result.push({ ...existing, id: undefined, startDate: toDay(addDays(parseDay(date), 1)) });
    return result.sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  const touching = ranges.filter((period) =>
    toDay(addDays(parseDay(period.endDate), 1)) === date || toDay(addDays(parseDay(date), 1)) === period.startDate
  );
  const merged = {
    ...(touching[0] || {}),
    startDate: touching.reduce((start, period) => period.startDate < start ? period.startDate : start, date),
    endDate: touching.reduce((end, period) => period.endDate > end ? period.endDate : end, date),
  };
  const result = ranges.filter((period) => !touching.includes(period));
  result.push(merged);
  return result.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/** Toggle one date while preserving period metadata and user ownership. */
export async function toggleCycleDay(userId, date) {
  const day = parseDay(date);
  if (!day) throw badRequest('Date is not a valid calendar day.');
  if (day > todayUTC()) throw badRequest('A period day cannot be recorded in the future.');

  const today = todayString();
  const docs = await CycleRecord.find({ user: userId }).sort({ startDate: 1 });
  const before = docs.map((doc) => ({
    id: String(doc._id),
    startDate: toDay(doc.startDate),
    endDate: toDay(doc.endDate),
    flow: doc.flow ?? null,
    cramps: doc.cramps ?? null,
    notes: doc.notes || '',
  }));
  const alreadyMarked = before.some((period) => period.startDate <= date && date <= (period.endDate || today));
  const after = togglePeriodDay(before, date, today);
  for (const period of after) {
    if (daysBetween(parseDay(period.startDate), parseDay(period.endDate)) + 1 > MAX_PERIOD_DAYS) {
      throw badRequest(`A period cannot be longer than ${MAX_PERIOD_DAYS} days.`);
    }
  }

  const docsById = new Map(docs.map((doc) => [String(doc._id), doc]));
  const retainedIds = new Set(after.map((period) => period.id).filter(Boolean));
  for (const period of after) {
    const doc = period.id ? docsById.get(period.id) : null;
    if (doc) {
      doc.startDate = parseDay(period.startDate);
      doc.endDate = parseDay(period.endDate);
      doc.flow = period.flow ?? null;
      doc.cramps = period.cramps ?? null;
      doc.notes = period.notes || '';
      await doc.save();
    } else {
      await CycleRecord.create({
        user: userId,
        startDate: parseDay(period.startDate),
        endDate: parseDay(period.endDate),
        flow: period.flow ?? null,
        cramps: period.cramps ?? null,
        notes: period.notes || '',
      });
    }
  }

  const removedIds = docs.filter((doc) => !retainedIds.has(String(doc._id))).map((doc) => doc._id);
  if (removedIds.length) await CycleRecord.deleteMany({ user: userId, _id: { $in: removedIds } });
  return { action: alreadyMarked ? 'unmarked' : 'marked' };
}
