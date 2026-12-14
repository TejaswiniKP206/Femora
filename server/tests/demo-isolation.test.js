import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app, client, signUp, setupDb, closeDb } from './helpers.js';

/**
 * Demo isolation from authentication.
 *
 * The demo must be usable with no database at all, so the fixture-only cases run
 * unconditionally. The two cases that need a real account (proving a signed-in
 * session is untouched, and that a production cookie cannot influence demo
 * output) connect to the shared test database and skip when it is unavailable.
 */

let dbUp = false;
beforeAll(async () => {
  try {
    await setupDb();
    dbUp = true;
  } catch {
    dbUp = false;
  }
});
afterAll(async () => {
  if (dbUp) await closeDb();
});

describe('demo isolation from authentication', () => {
  it('demo endpoints never issue or accept auth cookies', async () => {
    const c = client();
    const res = await c.get('/api/demo/session');
    expect(res.status).toBe(200);
    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((x) => /access_token|refresh_token/.test(x))).toBe(false);
  });

  it('demo session routes are public, self-describing and carry no identity', async () => {
    const c = client();
    const entered = await c.post('/api/demo/session');
    expect(entered.status).toBe(201);
    expect(entered.body.data.demo.isDemo).toBe(true);
    expect(entered.body.data.demo.readonly).toBe(true);
    expect(entered.body.data.user).toBeUndefined();
    expect(entered.headers['set-cookie']).toBeUndefined();

    const { body } = await c.get('/api/demo/session');
    expect(body.data.user.id).toMatch(/^demo-/);
    expect(body.data.user.email).toMatch(/@femora\.example$/);

    expect((await c.post('/api/demo/session/reset')).status).toBe(200);
    expect((await c.delete('/api/demo/session')).status).toBe(200);
  });

  it('demo requests carry no identity that a production route would accept', async () => {
    // /dashboard/summary requires a real session: a demo visitor has none.
    const c = client();
    const res = await c.get('/api/dashboard/summary');
    expect(res.status).toBe(401);
  });

  it('a signed-in session is unaffected by demo requests', async (ctx) => {
    if (!dbUp) return ctx.skip();
    const { c, user: u } = await signUp();
    const before = await c.get('/api/auth/me');
    expect(before.body.data.user.id).toBe(u.id);
    await c.post('/api/demo/session');
    await c.delete('/api/demo/session');
    const after = await c.get('/api/auth/me');
    expect(after.status).toBe(200);
    expect(after.body.data.user.id).toBe(u.id);
  });

  it('ignores a production auth cookie on demo routes (read-only fixtures only)', async (ctx) => {
    if (!dbUp) return ctx.skip();
    const { c } = await signUp();
    const res = await c.get('/api/demo/dashboard/summary');
    expect(res.status).toBe(200);
    // Clearly the fictional dataset, not the new (empty) account's data.
    expect(res.body.data.history.cyclesRecorded).toBeGreaterThan(5);
    expect(res.body.data.demo.isDemo).toBe(true);
  });
});
