import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { conflict, unauthorized } from '../utils/AppError.js';
import { parseDay } from '../utils/dates.js';
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies, verifyRefresh } from '../utils/tokens.js';
import { deleteAccountData } from '../services/accountService.js';

export const POLICY_VERSION = '2026-10';

export const register = asyncHandler(async (req, res) => {
  const b = req.valid.body;
  if (await User.exists({ email: b.email })) throw conflict('An account with that email already exists.');
  const now = new Date();
  let user;
  try {
    user = await User.create({
      displayName: b.displayName,
      email: b.email,
      passwordHash: await User.hashPassword(b.password),
      dateOfBirth: b.dateOfBirth ? parseDay(b.dateOfBirth) : null,
      wellness: b.wellness,
      consent: { privacyAcceptedAt: now, termsAcceptedAt: now, policyVersion: POLICY_VERSION },
    });
  } catch (err) {
    if (err?.code === 11000) throw conflict('An account with that email already exists.');
    throw err;
  }
  setAuthCookies(res, user);
  res.status(201).json({ success: true, data: { user: user.toPublic() } });
});

// Same message for unknown email and wrong password to avoid account enumeration.
const INVALID = 'Incorrect email or password.';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await user.verifyPassword(password));
  if (!ok) throw unauthorized(INVALID);
  if (user.status !== 'active') throw unauthorized('This account is not active.');
  setAuthCookies(res, user);
  res.json({ success: true, data: { user: user.toPublic() } });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw unauthorized();
  let payload;
  try {
    payload = verifyRefresh(token);
  } catch {
    clearAuthCookies(res);
    throw unauthorized('Your session has expired. Please sign in again.');
  }
  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active' || user.tokenVersion !== payload.v) {
    clearAuthCookies(res);
    throw unauthorized('Your session has expired. Please sign in again.');
  }
  setAuthCookies(res, user);
  res.json({ success: true, data: { user: user.toPublic() } });
});

export const logout = asyncHandler(async (req, res) => {
  // Invalidate refresh tokens server-side when we can identify the user.
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const { sub } = verifyRefresh(token);
      await User.updateOne({ _id: sub }, { $inc: { tokenVersion: 1 } });
    } catch {
      /* already invalid */
    }
  }
  clearAuthCookies(res);
  res.json({ success: true, data: { message: 'Signed out.' } });
});

export const me = (req, res) => res.json({ success: true, data: { user: req.user.toPublic() } });

// ----- profile -----
export const updateMe = asyncHandler(async (req, res) => {
  const b = req.valid.body;
  const user = req.user;
  if (b.displayName !== undefined) user.displayName = b.displayName;
  if (b.dateOfBirth !== undefined) user.dateOfBirth = b.dateOfBirth ? parseDay(b.dateOfBirth) : null;
  if (b.wellness) {
    for (const [k, v] of Object.entries(b.wellness)) user.wellness[k] = v;
  }
  await user.save();
  res.json({ success: true, data: { user: user.toPublic() } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.verifyPassword(currentPassword))) throw unauthorized('Current password is incorrect.');
  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion += 1; // signs out other devices
  await user.save();
  setAuthCookies(res, user);
  res.json({ success: true, data: { message: 'Password updated.' } });
});

export const deleteMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.verifyPassword(req.valid.body.password))) throw unauthorized('Password is incorrect.');
  await deleteAccountData(user._id);
  clearAuthCookies(res);
  res.json({ success: true, data: { message: 'Your account and associated data have been deleted.' } });
});
