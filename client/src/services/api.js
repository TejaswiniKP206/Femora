import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // HTTP-only auth cookies
  timeout: 15000,
  headers: { 'X-Requested-With': 'pcos-care-web' }, // CSRF defence header, required by the API
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      try {
        refreshing ||= api.post('/auth/refresh').finally(() => {
          refreshing = null;
        });
        await refreshing;
        return api(original);
      } catch {
        onUnauthorized?.();
      }
    }
    return Promise.reject(error);
  }
);

/** Turns any thrown error into a short, user-friendly message (never a stack trace). */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please check your connection and try again.';
  if (!error?.response) {
    return error?.isAxiosError || error?.message === 'Network Error'
      ? 'Unable to reach the server. Please check your internet connection and try again.'
      : fallback;
  }
  const body = error.response.data?.error;
  if (body?.details?.length) return body.details.map((d) => d.message).join(' ');
  return body?.message || fallback;
}

/** Field-level errors from a validation response: { fieldName: message } */
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.filter((d) => d.field).map((d) => [d.field, d.message]));
}

export const unwrap = (res) => res.data.data;
