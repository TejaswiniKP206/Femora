import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { setupDb, clearDb, closeDb, client, signUp, isoDaysAgo } from './helpers.js';
import { computeStats, withCycleLengths } from '../services/cycleService.js';

beforeAll(setupDb);
beforeEach(clearDb);
afterAll(closeDb);

const period = (startAgo, endAgo) => ({ startDate: isoDaysAgo(startAgo), ...(endAgo !== undefined && { endDate: isoDaysAgo(endAgo) }) });

describe('cycle records', () => {
  it('creates, reads, updates and deletes a cycle', async () => {
    const { c } = await signUp();
    const created = await c.post('/api/cycles').send({ ...period(20, 16), flow: 'medium', notes: 'synthetic note' });
    expect(created.status).toBe(201);
    expect(created.body.data.cycle.periodDays).toBe(5);
    const id = created.body.data.cycle.id;

    expect((await c.get(`/api/cycles/${id}`)).status).toBe(200);
    const upd = await c.patch(`/api/cycles/${id}`).send({ endDate: isoDaysAgo(17) });
    expect(upd.body.data.cycle.periodDays).toBe(4);
    expect((await c.delete(`/api/cycles/${id}`)).status).toBe(200);
    expect((await c.get(`/api/cycles/${id}`)).status).toBe(404);
  });

  it.each([
    ['future start date', { startDate: '2999-01-01' }],
    ['end before start', { startDate: isoDaysAgo(5), endDate: isoDaysAgo(8) }],
    ['impossible calendar date', { startDate: '2025-02-30' }],
    ['malformed date', { startDate: '12/01/2025' }],
    ['absurdly long period', { startDate: isoDaysAgo(100), endDate: isoDaysAgo(10) }],
    ['missing start', {}],
  ])('rejects %s', async (_n, body) => {
    const { c } = await signUp();
    expect((await c.post('/api/cycles').send(body)).status).toBe(400);
  });

  it('prevents duplicates and overlapping periods', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(20, 16));
    expect((await c.post('/api/cycles').send(period(20, 18))).status).toBe(409);
    expect((await c.post('/api/cycles').send(period(18))).status).toBe(409); // starts inside existing
    expect((await c.post('/api/cycles').send(period(22, 19))).status).toBe(409); // ends inside existing
  });

  it('accepts an open (incomplete) current period', async () => {
    const { c } = await signUp();
    const res = await c.post('/api/cycles').send(period(2));
    expect(res.status).toBe(201);
    expect(res.body.data.cycle.endDate).toBeNull();
    expect(res.body.data.cycle.periodDays).toBeNull();
  });

  it('computes cycle length from consecutive start dates', async () => {
    const { c } = await signUp();
    for (const [s, e] of [[90, 86], [62, 58], [33, 29], [5, 1]]) await c.post('/api/cycles').send(period(s, e));
    const res = await c.get('/api/cycles');
    const byStart = Object.fromEntries(res.body.data.cycles.map((x) => [x.startDate, x.cycleLengthDays]));
    expect(byStart[isoDaysAgo(90)]).toBe(28);
    expect(byStart[isoDaysAgo(62)]).toBe(29);
    expect(byStart[isoDaysAgo(33)]).toBe(28);
    expect(byStart[isoDaysAgo(5)]).toBeNull(); // newest has no measured length yet
    const stats = res.body.data.stats;
    expect(stats.measuredCycles).toBe(3);
    expect(stats.lastCycleLengthDays).toBe(28);
    expect(stats.estimate.isEstimate).toBe(true);
    expect(stats.estimate.caveat).toMatch(/estimate/i);
  });

  it('uses the explicit low-confidence default when there is one recorded period', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(10, 6));
    const { stats } = (await c.get('/api/cycles')).body.data;
    expect(stats.averageCycleLengthDays).toBe(28);
    expect(stats.averagePeriodDays).toBe(5);
    expect(stats.estimate.confidence).toBe('low');
    expect(stats.sufficientData).toBe(true);
  });

  it('notes cycles outside the commonly cited range without diagnosing', () => {
    const rows = withCycleLengths([
      { _id: 'a', startDate: new Date('2026-01-01'), endDate: null },
      { _id: 'b', startDate: new Date('2026-03-01'), endDate: null },
      { _id: 'c', startDate: new Date('2026-03-30'), endDate: null },
    ]);
    const stats = computeStats(rows);
    expect(stats.observations.join(' ')).toMatch(/not indicate a cause or a diagnosis/);
  });
});

describe('ownership isolation', () => {
  it("never exposes or modifies another user's records", async () => {
    const a = await signUp();
    const b = await signUp();
    const cycle = (await a.c.post('/api/cycles').send(period(10, 6))).body.data.cycle;
    const symptom = (
      await a.c.post('/api/symptoms').send({ category: 'mood', severity: 3, recordedAt: new Date().toISOString() })
    ).body.data.symptom;

    expect((await b.c.get(`/api/cycles/${cycle.id}`)).status).toBe(404);
    expect((await b.c.patch(`/api/cycles/${cycle.id}`).send({ notes: 'x' })).status).toBe(404);
    expect((await b.c.delete(`/api/cycles/${cycle.id}`)).status).toBe(404);
    expect((await b.c.get(`/api/symptoms/${symptom.id}`)).status).toBe(404);
    expect((await b.c.patch(`/api/symptoms/${symptom.id}`).send({ severity: 1 })).status).toBe(404);
    expect((await b.c.delete(`/api/symptoms/${symptom.id}`)).status).toBe(404);
    expect((await b.c.get('/api/cycles')).body.data.cycles).toHaveLength(0);
    expect((await b.c.get('/api/symptoms')).body.data.symptoms).toHaveLength(0);
    // A client-supplied user id must be ignored.
    const spoof = await b.c.post('/api/cycles').send({ ...period(40, 36), user: a.user.id });
    expect(spoof.status).toBe(201);
    expect((await a.c.get('/api/cycles')).body.data.cycles).toHaveLength(1);
  });
});

describe('symptom records', () => {
  const entry = (over = {}) => ({ category: 'fatigue-energy', severity: 3, recordedAt: new Date().toISOString(), ...over });

  it('creates and retrieves symptoms with context', async () => {
    const { c } = await signUp();
    const res = await c.post('/api/symptoms').send(entry({ notes: 'synthetic', context: { sleepQuality: 2, stressLevel: 4 } }));
    expect(res.status).toBe(201);
    expect(res.body.data.symptom.context).toEqual({ sleepQuality: 2, stressLevel: 4 });
    const list = await c.get('/api/symptoms');
    expect(list.body.meta.total).toBe(1);
  });

  it.each([
    ['severity 0', { severity: 0 }],
    ['severity 6', { severity: 6 }],
    ['fractional severity', { severity: 2.5 }],
    ['unknown category', { category: 'made-up' }],
    ['other without a name', { category: 'other' }],
    ['future time', { recordedAt: '2999-01-01T00:00:00Z' }],
    ['bad context rating', { context: { stressLevel: 9 } }],
  ])('rejects %s', async (_n, over) => {
    const { c } = await signUp();
    expect((await c.post('/api/symptoms').send(entry(over))).status).toBe(400);
  });

  it('filters by category and date range and paginates', async () => {
    const { c } = await signUp();
    const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
    await c.post('/api/symptoms').send(entry({ category: 'mood', recordedAt: day(1) }));
    await c.post('/api/symptoms').send(entry({ category: 'mood', recordedAt: day(30) }));
    await c.post('/api/symptoms').send(entry({ category: 'acne-skin', recordedAt: day(2) }));

    expect((await c.get('/api/symptoms?category=mood')).body.meta.total).toBe(2);
    expect((await c.get(`/api/symptoms?from=${isoDaysAgo(5)}`)).body.meta.total).toBe(2);
    const paged = await c.get('/api/symptoms?limit=1&page=2');
    expect(paged.body.data.symptoms).toHaveLength(1);
    expect((await c.get('/api/symptoms?category=bogus')).status).toBe(400);
  });

  it('updates and deletes', async () => {
    const { c } = await signUp();
    const id = (await c.post('/api/symptoms').send(entry())).body.data.symptom.id;
    const upd = await c.patch(`/api/symptoms/${id}`).send({ severity: 5 });
    expect(upd.body.data.symptom.severity).toBe(5);
    expect((await c.delete(`/api/symptoms/${id}`)).status).toBe(200);
  });

  it('rejects malformed ids', async () => {
    const { c } = await signUp();
    expect((await c.get('/api/symptoms/not-an-id')).status).toBe(400);
  });
});

describe('dashboard & insights', () => {
  it('returns honest empty states for a new user', async () => {
    const { c } = await signUp();
    const res = await c.get('/api/dashboard/summary');
    expect(res.status).toBe(200);
    expect(res.body.data.hasCycleData).toBe(false);
    expect(res.body.data.hasSymptomData).toBe(false);
    expect(res.body.data.cycleChart).toEqual([]);
    expect(res.body.data.cycleStats.averageCycleLengthDays).toBeNull();
    const sym = await c.get('/api/insights/symptoms');
    expect(sym.body.data.totalEntries).toBe(0);
  });

  it('summarises real records', async () => {
    const { c } = await signUp();
    await c.post('/api/cycles').send(period(60, 56));
    await c.post('/api/cycles').send(period(32, 28));
    await c.post('/api/symptoms').send({ category: 'mood', severity: 4, recordedAt: new Date().toISOString() });
    const res = (await c.get('/api/dashboard/summary')).body.data;
    expect(res.hasCycleData).toBe(true);
    expect(res.cycleChart).toEqual([{ startDate: isoDaysAgo(60), cycleLengthDays: 28 }]);
    expect(res.symptomSummary[0]).toMatchObject({ category: 'mood', count: 1 });
    const ins = (await c.get('/api/insights/symptoms?days=60')).body.data;
    expect(ins.frequency[0].category).toBe('mood');
    expect(ins.periodStarts).toContain(isoDaysAgo(32));
  });
});
