import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDb } from '../config/db.js';
import { User } from '../models/User.js';

export const app = createApp();
const HEADER = { 'X-Requested-With': 'pcos-care-web' };

export async function setupDb() {
  await connectDb();
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes();
}
export const clearDb = async () => {
  for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
};
export const closeDb = () => mongoose.disconnect();

/** A supertest agent that keeps cookies and always sends the CSRF header. */
export function client() {
  const agent = request.agent(app);
  const wrap = (m) => (url) => agent[m](url).set(HEADER);
  return { get: wrap('get'), post: wrap('post'), patch: wrap('patch'), delete: wrap('delete'), agent };
}

let counter = 0;
export const newUserBody = (over = {}) => ({
  displayName: `Test User ${++counter}`,
  email: `synthetic${counter}@example.test`,
  password: 'Passw0rd-synthetic',
  confirmPassword: 'Passw0rd-synthetic',
  acceptTerms: true,
  ...over,
});

export async function signUp(over = {}) {
  const c = client();
  const body = newUserBody(over);
  const res = await c.post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { c, user: res.body.data.user, body };
}

export async function signUpWithRole(role) {
  const s = await signUp();
  await User.updateOne({ _id: s.user.id }, { role });
  return s;
}

export const isoDaysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
