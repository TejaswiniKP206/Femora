import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'is required'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  // One or more comma-separated browser origins allowed to call the API.
  CLIENT_URL: z.string().min(1, 'is required'),
  // Optional override. Defaults: "lax" in development, "none" in production (cross-site Vercel/Render).
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Only variable names and rule messages are printed — never values.
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${problems}\nSee server/.env.example`);
}

const clientOrigins = parsed.data.CLIENT_URL.split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

for (const origin of clientOrigins) {
  try {
    new URL(origin);
  } catch {
    throw new Error('Invalid environment configuration: CLIENT_URL must contain valid URL(s)');
  }
}

export const env = {
  ...parsed.data,
  clientOrigins,
  isProd: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
  cookieSameSite:
    parsed.data.COOKIE_SAMESITE ?? (parsed.data.NODE_ENV === 'production' ? 'none' : 'lax'),
};
