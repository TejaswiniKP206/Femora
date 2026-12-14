import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app, setupDb, clearDb, closeDb, client, newUserBody, signUp } from './helpers.js';
import { User } from '../models/User.js';

beforeAll(setupDb);
beforeEach(clearDb);
afterAll(closeDb);

describe('registration', () => {
  it('registers, sets httpOnly cookies and never returns secrets', async () => {
    const c = client();
    const res = await c.post('/api/auth/register').send(newUserBody({ email: 'A@Example.test' }));
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('a@example.test');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tokenVersion/);
    const cookies = res.headers['set-cookie'].join(';');
    expect(cookies).toMatch(/access_token=.*HttpOnly/i);
    expect(cookies).toMatch(/refresh_token=.*HttpOnly/i);
  });

  it('hashes the password with bcrypt', async () => {
    const { body } = await signUp();
    const stored = await User.findOne({ email: body.email }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(body.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$\d{2}\$/);
    expect(await stored.verifyPassword(body.password)).toBe(true);
  });

  it('rejects duplicate emails with 409', async () => {
    const { body } = await signUp();
    const res = await client().post('/api/auth/register').send(newUserBody({ email: body.email }));
    expect(res.status).toBe(409);
  });

  it.each([
    ['weak password', { password: 'short1', confirmPassword: 'short1' }],
    ['mismatched confirmation', { confirmPassword: 'Different-pass1' }],
    ['missing consent', { acceptTerms: false }],
    ['bad email', { email: 'not-an-email' }],
    ['under-age date of birth', { dateOfBirth: new Date().toISOString().slice(0, 10) }],
  ])('rejects %s with 400', async (_n, over) => {
    const res = await client().post('/api/auth/register').send(newUserBody(over));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('does not require a PCOS diagnosis field', async () => {
    const res = await client().post('/api/auth/register').send(newUserBody());
    expect(res.status).toBe(201);
  });
});

describe('login / session', () => {
  it('logs in and reads /auth/me', async () => {
    const { body } = await signUp();
    const c = client();
    expect((await c.post('/api/auth/login').send({ email: body.email, password: body.password })).status).toBe(200);
    const me = await c.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(body.email);
  });

  it('uses the same error for unknown email and wrong password', async () => {
    const { body } = await signUp();
    const a = await client().post('/api/auth/login').send({ email: body.email, password: 'Wrong-pass-123' });
    const b = await client().post('/api/auth/login').send({ email: 'nobody@example.test', password: 'Wrong-pass-123' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  it('logs out and invalidates the refresh token', async () => {
    const { c } = await signUp();
    expect((await c.post('/api/auth/refresh').send()).status).toBe(200);
    expect((await c.post('/api/auth/logout').send()).status).toBe(200);
    expect((await c.get('/api/auth/me')).status).toBe(401);
  });

  it('refresh fails after logout elsewhere (tokenVersion bump)', async () => {
    const { c, user } = await signUp();
    await User.updateOne({ _id: user.id }, { $inc: { tokenVersion: 1 } });
    expect((await c.post('/api/auth/refresh').send()).status).toBe(401);
  });
});

describe('authentication middleware', () => {
  it('rejects requests without a token', async () => {
    const res = await client().get('/api/cycles');
    expect(res.status).toBe(401);
  });

  it('rejects a tampered token', async () => {
    const res = await request(app).get('/api/cycles').set('Cookie', 'access_token=abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const { user } = await signUp();
    const expired = jwt.sign({ sub: user.id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/cycles').set('Cookie', `access_token=${expired}`);
    expect(res.status).toBe(401);
  });

  it('blocks state-changing requests without the CSRF header', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'x@example.test', password: 'whatever12' });
    expect(res.status).toBe(403);
  });

  it('blocks state-changing requests from a disallowed Origin', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'pcos-care-web')
      .set('Origin', 'https://evil.example')
      .send({ email: 'x@example.test', password: 'whatever12' });
    expect(res.status).toBe(403);
  });

  it('ignores NoSQL operator payloads in login', async () => {
    await signUp();
    const res = await client().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });
});

describe('profile', () => {
  it('updates profile and wellness preferences', async () => {
    const { c } = await signUp();
    const res = await c.patch('/api/users/me').send({ displayName: 'Pseudonym', wellness: { dietary: 'vegetarian', goals: ['sleep'] } });
    expect(res.status).toBe(200);
    expect(res.body.data.user.wellness.dietary).toBe('vegetarian');
    expect(res.body.data.user.displayName).toBe('Pseudonym');
  });

  it('changes password only with the right current password', async () => {
    const { c, body } = await signUp();
    const bad = await c.patch('/api/users/me/password').send({ currentPassword: 'Nope-nope-123', newPassword: 'Brand-new-pass1' });
    expect(bad.status).toBe(401);
    const ok = await c.patch('/api/users/me/password').send({ currentPassword: body.password, newPassword: 'Brand-new-pass1' });
    expect(ok.status).toBe(200);
    const login = await client().post('/api/auth/login').send({ email: body.email, password: 'Brand-new-pass1' });
    expect(login.status).toBe(200);
  });
});
