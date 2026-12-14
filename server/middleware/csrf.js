import { env } from '../config/env.js';
import { forbidden } from '../utils/AppError.js';

export const CSRF_HEADER_VALUE = 'pcos-care-web';

/**
 * CSRF defence for cookie auth: state-changing requests must carry a custom header
 * (which browsers will not send cross-origin without a CORS preflight that we only
 * grant to CLIENT_URL) and, when an Origin header is present, it must be allow-listed.
 */
export function csrfProtection(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== CSRF_HEADER_VALUE) return next(forbidden('Missing CSRF header.'));
  const origin = req.get('origin');
  if (origin && !env.clientOrigins.includes(origin)) return next(forbidden('Origin not allowed.'));
  next();
}
