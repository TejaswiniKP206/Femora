import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
const ACCESS_TTL_SEC = 15 * 60;
const REFRESH_TTL_SEC = 7 * 24 * 60 * 60;

export const signAccess = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, { expiresIn: ACCESS_TTL_SEC });

export const signRefresh = (user) =>
  jwt.sign({ sub: String(user._id), v: user.tokenVersion }, env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_TTL_SEC });

export const verifyAccess = (token) => jwt.verify(token, env.JWT_SECRET);
export const verifyRefresh = (token) => jwt.verify(token, env.JWT_REFRESH_SECRET);

const baseCookie = () => ({
  httpOnly: true,
  secure: env.isProd || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
});

export function setAuthCookies(res, user) {
  res.cookie(ACCESS_COOKIE, signAccess(user), { ...baseCookie(), path: '/', maxAge: ACCESS_TTL_SEC * 1000 });
  res.cookie(REFRESH_COOKIE, signRefresh(user), {
    ...baseCookie(),
    path: '/api/auth',
    maxAge: REFRESH_TTL_SEC * 1000,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, { ...baseCookie(), path: '/' });
  res.clearCookie(REFRESH_COOKIE, { ...baseCookie(), path: '/api/auth' });
}
