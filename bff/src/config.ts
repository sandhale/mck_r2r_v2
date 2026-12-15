import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
  );

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  BACKEND_URL: z.string().url(),
  CORS_ORIGINS: csv,
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  BACKEND_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  READINESS_TIMEOUT_MS: z.coerce.number().int().positive().default(2_000),
  BODY_LIMIT: z.string().min(1).default('100kb'),
});

export type Config = Readonly<{
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  port: number;
  /** Backend origin without trailing slash and without the /api/v1 prefix. */
  backendUrl: string;
  corsOrigins: readonly string[];
  logLevel: string;
  backendTimeoutMs: number;
  readinessTimeoutMs: number;
  bodyLimit: string;
}>;

/** Parses the environment once. Throws a message naming every invalid or missing variable. */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid BFF configuration (see bff/.env.example): ${problems}`);
  }
  const v = parsed.data;
  return Object.freeze({
    nodeEnv: v.NODE_ENV,
    isProduction: v.NODE_ENV === 'production',
    port: v.PORT,
    backendUrl: v.BACKEND_URL.replace(/\/+$/, ''),
    corsOrigins: Object.freeze(v.CORS_ORIGINS),
    logLevel: v.LOG_LEVEL,
    backendTimeoutMs: v.BACKEND_TIMEOUT_MS,
    readinessTimeoutMs: v.READINESS_TIMEOUT_MS,
    bodyLimit: v.BODY_LIMIT,
  });
}
