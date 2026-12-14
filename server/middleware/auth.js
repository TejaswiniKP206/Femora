import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { forbidden, unauthorized } from '../utils/AppError.js';
import { ACCESS_COOKIE, verifyAccess } from '../utils/tokens.js';

async function loadUser(req) {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return null;
  let payload;
  try {
    payload = verifyAccess(token);
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }
  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active') throw unauthorized();
  return user;
}

/** Requires a valid session. The user id always comes from the verified token, never the client. */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const user = await loadUser(req);
  if (!user) throw unauthorized();
  req.user = user;
  next();
});

/** Attaches req.user when a valid session exists; never fails. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  try {
    req.user = (await loadUser(req)) || undefined;
  } catch {
    req.user = undefined;
  }
  next();
});

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(forbidden());
  next();
};
