import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { setupDb, clearDb, closeDb, signUp } from './helpers.js';
import { matchRecommendation, matchAll, userAllergenTags } from '../services/recommendationEngine.js';
import { recommendations } from '../data/recommendations.js';
import { seedReferenceContent } from '../services/seedService.js';

describe('rule engine (pure)', () => {
  const rec = (over) => ({ key: 'k', title: 'T', criteria: {}, dietCompatibility: [], allergenTags: [], ...over });

  it('matches vegetarian preference and explains why', () => {
    const m = matchRecommendation(rec({ criteria: { diet: ['vegetarian'] } }), { dietary: 'vegetarian' });
    expect(m.reasons[0]).toMatch(/vegetarian/);
  });

  it('does not match when no criterion applies', () => {
    expect(matchRecommendation(rec({ criteria: { diet: ['vegetarian'] } }), { dietary: 'non-vegetarian' })).toBeNull();
  });

  it('offers gentle movement to sedentary users', () => {
    const m = matchRecommendation(rec({ criteria: { activityLevel: ['sedentary'] } }), { activityLevel: 'sedentary' });
    expect(m).not.toBeNull();
    expect(matchRecommendation(rec({ criteria: { activityLevel: ['sedentary'] } }), { activityLevel: 'active' })).toBeNull();
  });

  it('matches sleep difficulty, goals and interests', () => {
    expect(matchRecommendation(rec({ criteria: { sleepDifficulty: true } }), { sleepDifficulty: true })).not.toBeNull();
    expect(matchRecommendation(rec({ criteria: { goals: ['stress'] } }), { goals: ['stress'] }).reasons[0]).toMatch(/stress management/);
    expect(matchRecommendation(rec({ criteria: { interests: ['nutrition'] } }), { interests: ['nutrition'] })).not.toBeNull();
  });

  it('excludes suggestions that conflict with allergies', () => {
    const r = rec({ criteria: { always: true }, allergenTags: ['nuts'] });
    expect(matchRecommendation(r, { allergies: ['Peanut allergy'] })).toBeNull();
    expect(matchRecommendation(r, { allergies: [] })).not.toBeNull();
    expect(userAllergenTags(['lactose intolerant'])).toEqual(['dairy']);
  });

  it('excludes diet-incompatible suggestions', () => {
    const r = rec({ criteria: { always: true }, dietCompatibility: ['vegetarian'] });
    expect(matchRecommendation(r, { dietary: 'vegan' })).toBeNull();
    expect(matchRecommendation(r, { dietary: 'vegetarian' })).not.toBeNull();
  });

  it('ranks specific matches above general ones', () => {
    const out = matchAll(
      [rec({ _id: '1', title: 'General', criteria: { always: true } }), rec({ _id: '2', title: 'Specific', criteria: { goals: ['sleep'] } })],
      { goals: ['sleep'] }
    );
    expect(out[0].title).toBe('Specific');
  });
});

describe('curated dataset safety', () => {
  const banned = /\b(fast(ing)?|keto|detox|cleanse|supplement|metformin|inositol|cure|reverse|treat(s|ment)? (of )?pcos|lose \d+)\b/i;

  it('every item has a source URL, review date and no banned claims', () => {
    for (const r of recommendations) {
      expect(r.source.url).toMatch(/^https:\/\//);
      expect(r.reviewDate).toBeInstanceOf(Date);
      expect(`${r.title} ${r.description}`).not.toMatch(banned);
    }
  });
});

describe('recommendation API', () => {
  beforeAll(async () => {
    await setupDb();
  });
  beforeEach(async () => {
    await clearDb();
    await seedReferenceContent();
  });
  afterAll(closeDb);

  it('returns personalised, explained items and supports save/dismiss', async () => {
    const { c } = await signUp({ wellness: { dietary: 'vegetarian', goals: ['sleep'], sleepDifficulty: true } });
    const res = await c.get('/api/recommendations');
    expect(res.status).toBe(200);
    const items = res.body.data.recommendations;
    expect(items.some((i) => i.key === 'nutrition-veg-protein')).toBe(true);
    expect(items.some((i) => i.key === 'nutrition-vegan-protein')).toBe(false);
    expect(items.every((i) => i.reason && i.source.url)).toBe(true);

    const first = items[0];
    expect((await c.post(`/api/recommendations/${first.id}/save`).send()).status).toBe(200);
    expect((await c.get('/api/recommendations/mine')).body.data.recommendations.map((r) => r.id)).toContain(first.id);

    const second = items[1];
    await c.post(`/api/recommendations/${second.id}/dismiss`).send();
    const after = (await c.get('/api/recommendations')).body.data.recommendations.map((r) => r.id);
    expect(after).not.toContain(second.id);
  });

  it('hides nut-containing suggestions for users with a nut allergy', async () => {
    const { c } = await signUp({ wellness: { goals: ['balanced-nutrition'], allergies: ['tree nuts'] } });
    const keys = (await c.get('/api/recommendations')).body.data.recommendations.map((r) => r.key);
    expect(keys).not.toContain('nutrition-nuts-seeds');
  });

  it('updating preferences changes the results', async () => {
    const { c } = await signUp();
    const before = (await c.get('/api/recommendations')).body.data.recommendations.map((r) => r.key);
    expect(before).not.toContain('sleep-routine');
    await c.patch('/api/users/me').send({ wellness: { sleepDifficulty: true } });
    const after = (await c.get('/api/recommendations')).body.data.recommendations.map((r) => r.key);
    expect(after).toContain('sleep-routine');
  });

  it('requires authentication', async () => {
    const { client } = await import('./helpers.js');
    expect((await client().get('/api/recommendations')).status).toBe(401);
  });
});
