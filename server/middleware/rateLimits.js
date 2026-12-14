import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    message: { success: false, error: { code: 'RATE_LIMITED', message } },
  });

const MIN = 60 * 1000;

export const apiLimiter = make(15 * MIN, 600, 'Too many requests. Please slow down.');
export const authLimiter = make(15 * MIN, 20, 'Too many attempts. Please try again in a few minutes.');
export const communityWriteLimiter = make(60 * MIN, 40, 'You are posting too quickly. Please try again later.');
export const reportLimiter = make(60 * MIN, 20, 'Too many reports. Please try again later.');
