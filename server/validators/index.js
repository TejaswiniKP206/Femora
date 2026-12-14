import { z } from 'zod';
import { parseDay, todayUTC } from '../utils/dates.js';
import { cleanText, cleanTag } from '../utils/sanitize.js';
import { DIETS, ACTIVITY_LEVELS, GOALS, INTERESTS, EXERCISE_TYPES } from '../models/User.js';
import { FLOWS, CRAMPS } from '../models/CycleRecord.js';
import { SYMPTOM_CATEGORIES } from '../models/SymptomRecord.js';
import { REACTION_TYPES, REPORT_REASONS } from '../models/Community.js';
import { RESOURCE_CATEGORIES } from '../models/EducationalResource.js';
import { MOODS } from '../models/DailyMood.js';

// ---------- primitives ----------
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const idParams = z.object({ id: objectId });

export const dayString = z
  .string()
  .refine((s) => parseDay(s) !== null, 'Use a real date in YYYY-MM-DD format');

const text = (max, min = 0) => z.string().max(max).transform(cleanText).pipe(z.string().min(min));
const optionalText = (max) => text(max).optional();
const page = z.coerce.number().int().min(1).max(10_000).default(1);
const limit = (def = 20, max = 100) => z.coerce.number().int().min(1).max(max).default(def);
const csv = z
  .string()
  .optional()
  .transform((s) => (s ? s.split(',').map((v) => v.trim()).filter(Boolean) : undefined));

export const pagination = z.object({ page, limit: limit() });

// ---------- auth ----------
const password = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const dob = dayString.refine((s) => {
  const d = parseDay(s);
  const age = (todayUTC() - d) / (365.25 * 86_400_000);
  return age >= 13 && age <= 120;
}, 'You must be at least 13 years old to use this service');

export const wellnessSchema = z
  .object({
    dietary: z.enum(DIETS),
    allergies: z.array(text(40, 1)).max(15),
    activityLevel: z.enum(ACTIVITY_LEVELS).nullable(),
    exerciseTypes: z.array(z.enum(EXERCISE_TYPES)).max(EXERCISE_TYPES.length),
    sleepHoursTypical: z.number().min(0).max(24).nullable(),
    sleepDifficulty: z.boolean(),
    goals: z.array(z.enum(GOALS)).max(GOALS.length),
    interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length),
  })
  .partial();

export const registerBody = z
  .object({
    displayName: text(40, 2),
    email: z.string().trim().toLowerCase().email().max(254),
    password,
    confirmPassword: z.string(),
    dateOfBirth: dob.optional(),
    wellness: wellnessSchema.optional(),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the privacy policy and terms of use' }) }),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

export const updateProfileBody = z
  .object({ displayName: text(40, 2), dateOfBirth: dob.nullable(), wellness: wellnessSchema })
  .partial();

export const changePasswordBody = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
  .refine((v) => v.currentPassword !== v.newPassword, { path: ['newPassword'], message: 'Choose a different password' });

export const deleteAccountBody = z.object({ password: z.string().min(1).max(128) });

// ---------- cycles ----------
export const cycleBody = z.object({
  startDate: dayString,
  endDate: dayString.nullable().optional(),
  flow: z.enum(FLOWS).nullable().optional(),
  cramps: z.enum(CRAMPS).nullable().optional(),
  notes: optionalText(1000),
});
export const cycleUpdateBody = cycleBody.partial();
export const cycleDayBody = z.object({ date: dayString });
export const cycleQuery = z.object({ from: dayString.optional(), to: dayString.optional(), page, limit: limit(50, 200) });

// ---------- symptoms ----------
const recordedAt = z
  .string()
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Use a valid date/time')
  .transform((s) => new Date(s));

const rating = z.number().int().min(1).max(5);

export const symptomBody = z
  .object({
    category: z.enum(SYMPTOM_CATEGORIES),
    customName: optionalText(60),
    severity: rating,
    recordedAt,
    notes: optionalText(1000),
    context: z.object({ sleepQuality: rating.nullable().optional(), stressLevel: rating.nullable().optional() }).optional(),
  })
  .refine((v) => v.category !== 'other' || (v.customName && v.customName.length > 0), {
    path: ['customName'],
    message: 'Name your symptom when choosing "Other"',
  });
export const symptomUpdateBody = z
  .object({
    category: z.enum(SYMPTOM_CATEGORIES),
    customName: optionalText(60),
    severity: rating,
    recordedAt,
    notes: optionalText(1000),
    context: z.object({ sleepQuality: rating.nullable().optional(), stressLevel: rating.nullable().optional() }),
  })
  .partial();
export const symptomQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  category: z.enum(SYMPTOM_CATEGORIES).optional(),
  page,
  limit: limit(20, 100),
});

// ---------- daily mood & menstrual pain ----------
export const moodBody = z.object({
  date: dayString,
  mood: z.enum(MOODS),
  notes: optionalText(1000),
});
export const moodUpdateBody = z.object({
  date: dayString.optional(),
  mood: z.enum(MOODS).optional(),
  notes: optionalText(1000),
});
export const moodQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  page,
  limit: limit(50, 366),
});

export const painBody = z.object({
  date: dayString,
  intensity: z.number().int().min(1).max(10),
  notes: optionalText(1000),
});
export const painUpdateBody = z.object({
  date: dayString.optional(),
  intensity: z.number().int().min(1).max(10).optional(),
  notes: optionalText(1000),
});
export const painQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  page,
  limit: limit(50, 366),
});

// ---------- cycle phases / calendar ----------
export const calendarQuery = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Use month in YYYY-MM format')
    .refine((s) => {
      const [y, m] = s.split('-').map(Number);
      return m >= 1 && m <= 12 && y >= 1900 && y <= 2100;
    }, 'Use a real month in YYYY-MM format')
    .optional(),
});

// ---------- insights ----------
export const cycleInsightsQuery = z.object({ months: z.coerce.number().int().min(1).max(60).default(12) });
export const moodInsightsQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  days: z.coerce.number().int().min(7).max(730).default(90),
});
export const painInsightsQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  days: z.coerce.number().int().min(7).max(730).default(90),
});
export const symptomInsightsQuery = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  days: z.coerce.number().int().min(7).max(730).default(90),
});

// ---------- recommendations / resources ----------
export const resourceQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(RESOURCE_CATEGORIES.map((c) => c.id)).optional(),
  page,
  limit: limit(12, 50),
});

// ---------- community ----------
const tags = z
  .array(z.string().transform(cleanTag))
  .max(5)
  .transform((a) => [...new Set(a.filter(Boolean))]);

export const postBody = z.object({
  content: text(3000, 3),
  displayName: text(40, 2).optional(),
  tags: tags.optional(),
});
export const postUpdateBody = z.object({ content: text(3000, 3), tags: tags.optional() });
export const commentBody = z.object({ content: text(1500, 1), displayName: text(40, 2).optional() });
export const commentUpdateBody = z.object({ content: text(1500, 1) });
export const reactionBody = z.object({ type: z.enum(REACTION_TYPES) });
export const feedQuery = z.object({
  q: z.string().trim().max(80).optional(),
  tag: z.string().transform(cleanTag).optional(),
  mine: z.enum(['true', 'false']).optional(),
  page,
  limit: limit(10, 50),
});
export const reportBody = z.object({
  contentType: z.enum(['post', 'comment']),
  contentId: objectId,
  reason: z.enum(REPORT_REASONS),
  details: optionalText(500),
});
export const reportQuery = z.object({ status: z.enum(['open', 'resolved', 'dismissed']).default('open'), page, limit: limit(20, 50) });
export const reportReviewBody = z.object({ action: z.enum(['remove', 'dismiss']) });

// ---------- telehealth ----------
export const providerBody = z.object({
  name: text(120, 2),
  specialty: text(120, 2),
  description: text(600, 10),
  bookingUrl: z.string().url().refine((u) => u.startsWith('https://'), 'Must be an https URL'),
  verificationStatus: z.enum(['unverified', 'verified']).default('unverified'),
  lastVerifiedAt: dayString.optional(),
});

export { csv };

// ---------- demo ----------
/**
 * Demo endpoints take the same query shapes but must never accept a user,
 * account or record identifier. This middleware strips anything not on the
 * allow-list so demo requests cannot be steered at production resources.
 */
const DEMO_ALLOWED_QUERY = new Set(['month', 'months', 'days', 'from', 'to', 'page', 'limit', 'q', 'category', 'tag', 'mine']);
export function demoQueryDefaults(req, _res, next) {
  const safe = {};
  for (const [key, value] of Object.entries(req.query)) {
    if (DEMO_ALLOWED_QUERY.has(key)) safe[key] = value;
  }
  req.query = safe;
  next();
}
