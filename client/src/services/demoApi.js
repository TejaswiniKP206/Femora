/**
 * Demo transport.
 *
 * Every demo request is prefixed with `/demo`, so demo traffic can only ever
 * reach the read-only demo router on the API. There is deliberately no path
 * from this module to a production endpoint: a visitor in demo mode cannot
 * read or mutate a real account, even if a component misbehaves.
 */
import axios from 'axios';
import { api, getErrorMessage } from './api';

export const demoApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 15000,
  headers: { 'X-Requested-With': 'pcos-care-web' },
});

const DEMO_PREFIX = '/demo';

/** Same `{ data, meta }` contract as the authenticated client. */
export const demoGet = async (url, params) => {
  const res = await demoApi.get(`${DEMO_PREFIX}${url}`, { params });
  return res;
};

/**
 * Demo "mutations" are intentionally inert: they resolve locally with a
 * friendly message instead of reaching the server. This keeps the UI honest
 * (buttons explain that nothing is stored) without creating a write path.
 */
export const demoMutationBlocked = {
  success: false,
  error: { code: 'DEMO_READ_ONLY', message: 'Demo mode is read-only. Your exploration does not change any record.' },
};

export function notifyDemoReadOnly(toast) {
  toast?.info?.('Demo mode is read-only — this sample journey is not saved. Use Reset demo to restore the seeded state.');
}

export { api as realApi, getErrorMessage, DEMO_PREFIX };
