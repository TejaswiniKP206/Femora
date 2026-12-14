import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { setupDb, clearDb, closeDb, client, signUp, isoDaysAgo } from './helpers.js';
import { DailyMood } from '../models/DailyMood.js';
import { MenstrualPain } from '../models/MenstrualPain.js';
import { CycleRecord } from '../models/CycleRecord.js';

// Integration tests for the four-phase cycle engine, mood tracking, menstrual
// pain tracking, fertility estimates and the account-deletion cascade.
// Requires a reachable disposable MongoDB (same convention as tracking.test.js).

beforeAll(setupDb);
beforeEach(clearDb);
afterAll(closeDb);

const period = (startAgo, endAgo) => ({
  startDate: isoDaysAgo(startAgo),
  ...(endAgo !== undefined && { endDate: isoDaysAgo(endAgo) }),
});

/** Seeds four regular 28-day cycles; the most recent period ran 6 → 2 days ago. */
async function seedRegularCycles(c) {
  for (const [s, e] of [[90, 86], [62, 58], [34, 30], [6, 2]]) {
    await c.post('/api/cycles').send(period(s, e));
  }
}

describe('period-day toggle API', () => {
  it('extends adjacent days and splits a period when a middle day is unmarked', async () => {
    const { c } = await signUp();
    const dates = [isoDaysAgo(4), isoDaysAgo(3), isoDaysAgo(2)];
    for (const date of dates) expect((await c.post('/api/cycles/toggle-day').send({ date })).status).toBe(200);
    let list = await c.get('/api/cycles?limit=20');
    expect(list.body.data.cycles).toHaveLength(1);
    expect(list.body.data.cycles[0].startDate).toBe(dates[0]);
    expect(list.body.data.cycles[0].endDate).toBe(dates[2]);

    await c.post('/api/cycles/toggle-day').send({ date: dates[1] });
    list = await c.get('/api/cycles?limit=20');
    expect(list.body.data.cycles).toHaveLength(2);
    expect(list.body.data.cycles.map((cycle) => [cycle.startDate, cycle.endDate])).toEqual([
      [dates[2], dates[2]], [dates[0], dates[0]],
    ]);
  });

  it('rejects invalid and future dates', async () => {
    const { c } = await signUp();
    expect((await c.post('/api/cycles/toggle-day').send({ date: 'not-a-day' })).status).toBe(400);
    expect((await c.post('/api/cycles/toggle-day').send({ date: isoDaysAgo(-1) })).status).toBe(400);
  });
});

describe('phase engine & calendar API', () => {
  it('reports sufficient personalized data with estimates for regular cycles', async () => {
    const { c } = await signUp();
    await seedRegularCycles(c);
    const res = await c.get('/api/cycles/phases');
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.measuredCycles).toBe(3);
    expect(d.sufficientData).toBe(true);
    expect(d.averageCycleLengthDays).toBe(28);
    expect(d.fertility.available).toBe(true);
    expect(d.fertility.isEstimate).toBe(true);
    expect(d.fertility.disclaimer).toContain('contraceptive method');
    expect(JSON.stringify(d.fertility)).not.toMatch(/\d+\s?%/);
    const current = d.currentPhase;
    expect(current.phase).toBe('menstruation'); // today is 4 days into the period
    expect(current.isRecordedMenstruation).toBe(true);
    const statuses = Object.fromEntries(d.phases.map((p) => [p.key, p.status]));
    expect(statuses.menstruation).toBe('recorded');
  });

  it('uses a low-confidence default prediction with one recorded period', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(10, 6));
    const res = await c.get('/api/cycles/phases');
    const d = res.body.data;
    expect(d.sufficientData).toBe(true);
    expect(d.fertility.available).toBe(true);
    expect(d.nextPeriod.confidence).toBe('low');
    expect(d.averageCycleLengthDays).toBe(28);
    expect(d.averagePeriodDays).toBe(5);
  });

  it('serves month calendar data with phases, indicators and mood/pain slots', async () => {
    const { c } = await signUp();
    await seedRegularCycles(c);
    const month = isoDaysAgo(6).slice(0, 7);
    const res = await c.get(`/api/cycles/calendar?month=${month}`);
    expect(res.status).toBe(200);
    const { days, phaseModel } = res.body.data;
    expect(days.length).toBeGreaterThanOrEqual(28);
    const startDay = days.find((d) => d.date === isoDaysAgo(6));
    expect(startDay.isRecordedMenstruation).toBe(true);
    expect(startDay.isPeriodStart).toBe(true);
    expect(startDay.phase).toBe('menstruation');
    expect(startDay.cycleDay).toBe(1);
    expect(startDay.mood).toBeNull();
    expect(phaseModel.sufficientData).toBe(true);
  });

  it('rejects malformed month parameters', async () => {
    const { c } = await signUp();
    expect((await c.get('/api/cycles/calendar?month=2025-13')).status).toBe(400);
    expect((await c.get('/api/cycles/calendar?month=garbage')).status).toBe(400);
    expect((await c.get('/api/cycles/calendar?month=2025-02')).status).toBe(200);
  });
});

describe('mood tracking API', () => {
  it('creates, reads, updates and deletes a mood entry', async () => {
    const { c } = await signUp();
    const date = isoDaysAgo(3);
    const created = await c.post('/api/moods').send({ date, mood: 'calm', notes: 'synthetic note' });
    expect(created.status).toBe(201);
    const id = created.body.data.mood.id;

    const list = await c.get('/api/moods');
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data.moods[0].mood).toBe('calm');

    const upd = await c.patch(`/api/moods/${id}`).send({ mood: 'happy', notes: 'updated' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.mood.mood).toBe('happy');
    expect(upd.body.data.mood.notes).toBe('updated');

    expect((await c.delete(`/api/moods/${id}`)).status).toBe(200);
    expect((await c.get(`/api/moods/${id}`)).status).toBe(404);
  });

  it('enforces one primary mood per user per date', async () => {
    const { c } = await signUp();
    const date = isoDaysAgo(2);
    expect((await c.post('/api/moods').send({ date, mood: 'calm' })).status).toBe(201);
    const again = await c.post('/api/moods').send({ date, mood: 'tired' });
    expect(again.status).toBe(200); // upserts, does not duplicate
    const list = await c.get('/api/moods');
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data.moods[0].mood).toBe('tired');
  });

  it('rejects invalid moods and future dates', async () => {
    const { c } = await signUp();
    expect((await c.post('/api/moods').send({ date: isoDaysAgo(1), mood: 'ecstatic' })).status).toBe(400);
    expect((await c.post('/api/moods').send({ date: isoDaysAgo(-1), mood: 'calm' })).status).toBe(400);
  });

  it('rejects date collisions on update', async () => {
    const { c } = await signUp();
    await c.post('/api/moods').send({ date: isoDaysAgo(5), mood: 'calm' });
    const second = await c.post('/api/moods').send({ date: isoDaysAgo(4), mood: 'sad' });
    const id = second.body.data.mood.id;
    expect((await c.patch(`/api/moods/${id}`).send({ date: isoDaysAgo(5) })).status).toBe(400);
  });

  it('allows moods on any date, even with no cycles recorded', async () => {
    const { c } = await signUp();
    expect((await c.post('/api/moods').send({ date: isoDaysAgo(10), mood: 'energetic' })).status).toBe(201);
  });

  it('isolates mood entries between users', async () => {
    const { c: a } = await signUp();
    const { c: b } = await signUp();
    const created = await a.post('/api/moods').send({ date: isoDaysAgo(1), mood: 'calm' });
    const id = created.body.data.mood.id;
    expect((await b.get(`/api/moods/${id}`)).status).toBe(404);
    expect((await b.patch(`/api/moods/${id}`).send({ mood: 'sad' })).status).toBe(404);
    expect((await b.delete(`/api/moods/${id}`)).status).toBe(404);
  });

  it('shows recorded moods on the calendar', async () => {
    const { c } = await signUp();
    const date = isoDaysAgo(2);
    await c.post('/api/moods').send({ date, mood: 'happy' });
    const month = date.slice(0, 7);
    const res = await c.get(`/api/cycles/calendar?month=${month}`);
    const day = res.body.data.days.find((d) => d.date === date);
    expect(day.mood).toBe('happy');
    expect(day.moodEntry.mood).toBe('happy');
  });
});

describe('menstrual pain API', () => {
  it('rejects pain entries outside recorded menstruation', async () => {
    const { c } = await signUp();
    expect((await c.post('/api/pain').send({ date: isoDaysAgo(3), intensity: 5 })).status).toBe(400);
  });

  it('creates, updates and deletes pain on recorded period days', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    const date = isoDaysAgo(4);
    const created = await c.post('/api/pain').send({ date, intensity: 6, notes: 'synthetic' });
    expect(created.status).toBe(201);
    const id = created.body.data.pain.id;
    expect(created.body.data.pain.intensity).toBe(6);

    const upd = await c.patch(`/api/pain/${id}`).send({ intensity: 8 });
    expect(upd.status).toBe(200);
    expect(upd.body.data.pain.intensity).toBe(8);

    expect((await c.get('/api/pain')).body.meta.total).toBe(1);
    expect((await c.delete(`/api/pain/${id}`)).status).toBe(200);
    expect((await c.get('/api/pain')).body.meta.total).toBe(0);
  });

  it('rejects out-of-range intensity values', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    const date = isoDaysAgo(4);
    expect((await c.post('/api/pain').send({ date, intensity: 0 })).status).toBe(400);
    expect((await c.post('/api/pain').send({ date, intensity: 11 })).status).toBe(400);
    expect((await c.post('/api/pain').send({ date, intensity: 10 })).status).toBe(201);
  });

  it('upserts a single pain entry per date', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    const date = isoDaysAgo(4);
    await c.post('/api/pain').send({ date, intensity: 3 });
    expect((await c.post('/api/pain').send({ date, intensity: 7 })).status).toBe(200);
    const list = await c.get('/api/pain');
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data.pain[0].intensity).toBe(7);
  });

  it('preserves pain history when period dates are edited', async () => {
    const { c } = await signUp();
    const created = await c.post('/api/cycles').send(period(15, 11));
    const cycleId = created.body.data.cycle.id;
    const painDate = isoDaysAgo(13);
    await c.post('/api/pain').send({ date: painDate, intensity: 6 });

    // Move the period far away from the pain date.
    const edit = await c.patch(`/api/cycles/${cycleId}`).send({ startDate: isoDaysAgo(40), endDate: isoDaysAgo(36) });
    expect(edit.status).toBe(200);

    const list = await c.get('/api/pain');
    expect(list.body.meta.total).toBe(1); // history preserved
    // New entries on the old date are now rejected.
    expect((await c.post('/api/pain').send({ date: painDate, intensity: 2 })).status).toBe(400);
  });

  it('isolates pain entries between users', async () => {
    const { c: a } = await signUp();
    const { c: b } = await signUp();
    await a.post('/api/cycles').send(period(6, 2));
    const created = await a.post('/api/pain').send({ date: isoDaysAgo(4), intensity: 5 });
    const id = created.body.data.pain.id;
    expect((await b.get(`/api/pain/${id}`)).status).toBe(404);
    expect((await b.patch(`/api/pain/${id}`).send({ intensity: 1 })).status).toBe(404);
    expect((await b.delete(`/api/pain/${id}`)).status).toBe(404);
  });

  it('shows recorded pain on the calendar', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    const date = isoDaysAgo(4);
    await c.post('/api/pain').send({ date, intensity: 9 });
    const month = date.slice(0, 7);
    const res = await c.get(`/api/cycles/calendar?month=${month}`);
    const day = res.body.data.days.find((d) => d.date === date);
    expect(day.pain).toBe(9);
    expect(day.painEntry.intensity).toBe(9);
  });
});

describe('insights APIs use persisted records only', () => {
  it('aggregates mood and pain insights from actual entries', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    await c.post('/api/moods').send({ date: isoDaysAgo(6), mood: 'calm' });
    await c.post('/api/moods').send({ date: isoDaysAgo(5), mood: 'calm' });
    await c.post('/api/moods').send({ date: isoDaysAgo(4), mood: 'tired' });
    await c.post('/api/pain').send({ date: isoDaysAgo(6), intensity: 4 });
    await c.post('/api/pain').send({ date: isoDaysAgo(4), intensity: 8 });

    const moods = await c.get('/api/insights/moods?days=90');
    expect(moods.body.data.totalEntries).toBe(3);
    expect(moods.body.data.mostFrequentMood).toBe('calm');
    expect(moods.body.data.distribution[0]).toEqual({ mood: 'calm', count: 2 });

    const pain = await c.get('/api/insights/pain?days=365');
    expect(pain.body.data.totalEntries).toBe(2);
    expect(pain.body.data.maxIntensity).toBe(8);
    expect(pain.body.data.averageIntensity).toBe(6);
  });
});

describe('account deletion cascade', () => {
  it('removes cycle, mood and pain records with the account', async () => {
    const { c, user, body } = await signUp();
    await c.post('/api/cycles').send(period(6, 2));
    await c.post('/api/moods').send({ date: isoDaysAgo(4), mood: 'neutral' });
    await c.post('/api/pain').send({ date: isoDaysAgo(4), intensity: 5 });
    const uid = user.id;

    expect(await CycleRecord.countDocuments({ user: uid })).toBe(1);
    expect(await DailyMood.countDocuments({ user: uid })).toBe(1);
    expect(await MenstrualPain.countDocuments({ user: uid })).toBe(1);

    const res = await c.delete('/api/users/me').send({ password: body.password });
    expect(res.status).toBe(200);
    expect(await CycleRecord.countDocuments({ user: uid })).toBe(0);
    expect(await DailyMood.countDocuments({ user: uid })).toBe(0);
    expect(await MenstrualPain.countDocuments({ user: uid })).toBe(0);
  });
});
