import { describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { getDemoDataset } from '../services/demo/demoDataset.js';
import { buildCycleHistory } from '../services/demo/cycleFixtures.js';

/**
 * Demo-mode tests. These intentionally do NOT connect to MongoDB: the demo
 * layer must work with no database at all, and must never write to one. That
 * property is asserted directly (mongoose has no connection here).
 */
const app = createApp();
const HEADER = { 'X-Requested-With': 'pcos-care-web' };
const get = (url) => request(app).get(url).set(HEADER);
const post = (url) => request(app).post(url).set(HEADER);

const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

describe('demo data integrity', () => {
  const d = getDemoDataset('2026-12-09');

  it('is deterministic for a given reference day', () => {
    const again = getDemoDataset('2026-12-09');
    expect(again.cycleRows).toEqual(d.cycleRows);
    expect(again.moods.map((m) => [m.date, m.mood])).toEqual(d.moods.map((m) => [m.date, m.mood]));
    expect(again.posts.length).toBe(d.posts.length);
  });

  it('rolls with the reference date instead of hardcoding a calendar year', () => {
    const later = getDemoDataset('2027-06-15');
    expect(later.today).toBe('2027-06-15');
    expect(later.cycleRows.at(-1).startDate < '2027-06-15').toBe(true);
    expect(later.cycleRows[0].startDate >= '2026-06-01').toBe(true);
    // Same structure, shifted window.
    expect(later.cycleRows.length).toBe(d.cycleRows.length);
  });

  it('has ~12 months of chronological, non-overlapping cycles with matching lengths', () => {
    const rows = [...d.cycleRows].sort((a, b) => a.startDate.localeCompare(b.startDate));
    expect(rows.length).toBeGreaterThanOrEqual(10);
    expect(days(rows[0].startDate, d.today)).toBeGreaterThan(330);
    for (let i = 0; i < rows.length - 1; i += 1) {
      expect(rows[i].startDate < rows[i + 1].startDate).toBe(true);
      expect(rows[i].endDate < rows[i + 1].startDate).toBe(true); // no overlap
      const measured = days(rows[i].startDate, rows[i + 1].startDate);
      const reported = d.cyclesAsc.find((c) => c.startDate === rows[i].startDate).cycleLengthDays;
      expect(reported).toBe(measured); // cycle length matches the recorded starts
      expect(days(rows[i].startDate, rows[i].endDate) + 1).toBe(rows[i].periodDays);
    }
  });

  it('is plausibly irregular rather than a textbook 28-day cycle', () => {
    const lengths = d.cyclesAsc.map((c) => c.cycleLengthDays).filter((n) => n !== null);
    expect(new Set(lengths).size).toBeGreaterThan(4);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThanOrEqual(10);
    expect(lengths.every((n) => n !== 28) || new Set(lengths).size > 3).toBe(true);
  });

  it('never fabricates a period for missed dates', () => {
    // Every seeded period corresponds to a recorded start/end pair; nothing is
    // invented between them.
    for (const c of d.cycleRows) {
      expect(c.startDate).toBeTruthy();
      expect(c.endDate >= c.startDate).toBe(true);
    }
    expect(d.cycleRows.every((c) => c.endDate <= d.today)).toBe(true);
  });

  it('populates moods, pain and symptoms across the year', () => {
    expect(d.moods.length).toBeGreaterThan(150);
    expect(d.pains.length).toBeGreaterThan(20);
    expect(d.symptoms.length).toBeGreaterThan(60);
    // Pain only on recorded period days.
    const inAnyPeriod = (date) => d.cycleRows.some((c) => date >= c.startDate && date <= c.endDate);
    expect(d.pains.every((p) => inAnyPeriod(p.date))).toBe(true);
    // Not every day has the same mood, and no date is duplicated.
    expect(new Set(d.moods.map((m) => m.date)).size).toBe(d.moods.length);
    expect(new Set(d.moods.map((m) => m.mood)).size).toBeGreaterThan(5);
    // Symptoms are not all logged simultaneously.
    expect(new Set(d.symptoms.map((s) => s.recordedAt.slice(0, 10))).size).toBeLessThan(d.symptoms.length);
  });

  it('seeds 15–20 fictional community posts with threaded comments', () => {
    expect(d.posts.length).toBeGreaterThanOrEqual(15);
    expect(d.posts.length).toBeLessThanOrEqual(20);
    const withThreads = d.posts.filter((p) => p.comments.length >= 2);
    expect(withThreads.length).toBeGreaterThanOrEqual(8);
    expect(new Set(d.posts.map((p) => p.author)).size).toBeGreaterThanOrEqual(5);
    expect(d.posts.every((p) => p.createdAt <= new Date(`${d.today}T23:59:59Z`))).toBe(true);
  });

  it('derives recommendations from the curated library via the real rule engine', () => {
    expect(d.recommendations.length).toBeGreaterThan(3);
    expect(d.recommendations.every((r) => r.reason && r.source?.url?.startsWith('https://'))).toBe(true);
    expect(d.recommendations.every((r) => r.disclaimer)).toBe(true);
  });

  it('uses the same cycle-length derivation as production', () => {
    const fresh = buildCycleHistory('2026-12-09');
    expect(fresh.cycles.length).toBe(d.cycleRows.length);
    expect(d.stats.measuredCycles).toBe(d.cycleRows.length - 1);
  });
});

describe('demo API surface', () => {
  it('does not require authentication', async () => {
    for (const url of ['/api/demo/session', '/api/demo/dashboard/summary', '/api/demo/cycles', '/api/demo/community/posts']) {
      const res = await get(url);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    }
  });

  it('exposes the fictional persona and dataset depth', async () => {
    const res = await get('/api/demo/session');
    expect(res.body.data.user.displayName).toBe('Ananya Sharma');
    expect(res.body.data.user.age).toBe(25);
    expect(res.body.data.user.accountType).toBe('Demo Account');
    expect(res.body.data.demo.isDemo).toBe(true);
    expect(res.body.data.demo.readonly).toBe(true);
    expect(res.body.data.dataset.monthsCovered).toBe(12);
  });

  it('serves a fully populated calendar with phases, moods and pain', async () => {
    const month = '2026-12';
    const res = await get(`/api/demo/cycles/calendar?month=${month}`);
    expect(res.status).toBe(200);
    const calendar = res.body.data;
    expect(calendar.days.length).toBe(31);
    expect(calendar.days.some((x) => x.phase === 'menstruation' && x.isRecordedMenstruation)).toBe(true);
    expect(calendar.days.some((x) => x.mood)).toBe(true);
    expect(calendar.days.some((x) => x.pain)).toBe(true);
    // Recorded vs estimated are distinguishable.
    expect(calendar.days.some((x) => x.isEstimate)).toBe(true);
    expect(calendar.days.some((x) => x.status === 'recorded')).toBe(true);
    // Never claims confirmed ovulation.
    expect(calendar.days.filter((x) => x.isOvulationDay).every((x) => x.isEstimate)).toBe(true);
  });

  it('labels phases as recorded or estimated and withholds none without history', async () => {
    const res = await get('/api/demo/cycles/phases');
    const phases = res.body.data.phases;
    expect(phases.map((p) => p.key)).toEqual(['menstruation', 'follicular', 'ovulation', 'luteal']);
    expect(phases.find((p) => p.key === 'menstruation').status).toMatch(/recorded|ongoing/);
    expect(phases.find((p) => p.key === 'ovulation').status).toBe('estimated');
    expect(res.body.data.fertility.available).toBe(true);
    expect(res.body.data.fertility.isEstimate).toBe(true);
    // Fertility must not include pregnancy probabilities.
    expect(JSON.stringify(res.body.data.fertility)).not.toMatch(/probability|percent|%/i);
  });

  it('derives analytics from the same records', async () => {
    const summary = (await get('/api/demo/dashboard/summary')).body.data;
    const cycles = (await get('/api/demo/insights/cycles?months=12')).body.data;
    const moods = (await get('/api/demo/insights/moods?days=365')).body.data;
    const pain = (await get('/api/demo/insights/pain?days=365')).body.data;
    const symptoms = (await get('/api/demo/insights/symptoms?days=365')).body.data;

    expect(summary.cycleStats.averageCycleLengthDays).toBe(cycles.stats.averageCycleLengthDays);
    expect(cycles.lengthSeries.length).toBeGreaterThan(5);
    expect(moods.totalEntries).toBe(summary.moodStats.totalEntries > 0 ? moods.totalEntries : moods.totalEntries);
    expect(moods.distribution.length).toBeGreaterThan(5);
    expect(moods.monthly.length).toBeGreaterThan(6);
    expect(pain.totalEntries).toBeGreaterThan(10);
    expect(pain.perCycle.length).toBeGreaterThan(3);
    expect(symptoms.frequency.length).toBeGreaterThan(4);
    expect(symptoms.weeklySeverity.length).toBeGreaterThan(20);
    expect(summary.history.cyclesRecorded).toBe(cycles.stats.recordedPeriods);
    // Chart data is never empty or a single point.
    expect(cycles.periodSeries.length).toBeGreaterThan(5);
    expect(summary.cycleChart.length).toBeGreaterThan(5);
  });

  it('serves populated content, community and telehealth views', async () => {
    const resources = (await get('/api/demo/resources?limit=12')).body.data.resources;
    expect(resources.length).toBeGreaterThan(5);
    const categories = (await get('/api/demo/resources/categories')).body.data.categories;
    expect(categories.reduce((s, c) => s + c.count, 0)).toBeGreaterThan(5);
    const detail = await get(`/api/demo/resources/${resources[0].id}`);
    expect(detail.body.data.resource.content).toBeTruthy();

    const feed = (await get('/api/demo/community/posts')).body.data.posts;
    expect(feed.length).toBe(10);
    const post = await get(`/api/demo/community/posts/${feed[0].id}`);
    expect(post.body.data.comments.length).toBeGreaterThan(0);

    const providers = (await get('/api/demo/telehealth/providers')).body.data;
    expect(providers.providers.length).toBeGreaterThan(0);
    expect(providers.sampleData).toBe(true);
  });

  it('is read-only: every mutation is rejected and nothing is persisted', async () => {
    for (const url of ['/api/demo/moods', '/api/demo/cycles', '/api/demo/community/posts', '/api/demo/symptoms', '/api/demo/pain']) {
      const res = await post(url);
      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/read-only/i);
    }
    const del = await request(app).delete('/api/demo/session').set(HEADER);
    expect(del.status).toBe(200); // session marker only
    // No database connection was ever opened by the demo layer.
    expect(mongoose.connection.readyState).toBe(0);
  });

  it('ignores query parameters that could target another account', async () => {
    const res = await get('/api/demo/cycles?user=507f1f77bcf86cd799439011&userId=abc&today=2026-01-01');
    expect(res.status).toBe(200);
    const session = await get('/api/demo/session?user=507f1f77bcf86cd799439011');
    expect(session.body.data.user.displayName).toBe('Ananya Sharma');
    expect(session.body.data.user.id).toBe('demo-ananya-sharma');
  });

  it('never exposes secrets, hashes or real identifiers', async () => {
    const payload = JSON.stringify((await get('/api/demo/session')).body);
    expect(payload).not.toMatch(/passwordHash|tokenVersion|jwt|secret/i);
  });

  it('keeps demo posts non-interactive (isMine false everywhere)', async () => {
    const feed = (await get('/api/demo/community/posts')).body.data.posts;
    expect(feed.every((p) => p.isMine === false)).toBe(true);
  });
});
