import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const backendPort = process.env.E2E_BACKEND_PORT ?? '18080';
const bffPort = process.env.E2E_BFF_PORT ?? '14000';
const frontendPort = process.env.E2E_FRONTEND_PORT ?? '5173';
const host = '127.0.0.1';
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

/** Parses KEY=VALUE lines (backend/dev.env is the single source of seed credentials). */
function readEnvFile(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m?.[1]) out[m[1]] = (m[2] ?? '').trim();
  }
  return out;
}

const devEnv = readEnvFile(resolve(root, 'backend/dev.env'));
// Specs and the login helper read the seed credentials from the environment.
process.env.APP_SEED_EMAIL ??= devEnv.APP_SEED_EMAIL;
process.env.APP_SEED_PASSWORD ??= devEnv.APP_SEED_PASSWORD;
process.env.APP_SEED_EMAIL_2 ??= devEnv.APP_SEED_EMAIL_2;
process.env.APP_SEED_PASSWORD_2 ??= devEnv.APP_SEED_PASSWORD_2;

const backendEnv: Record<string, string> = {
  ...process.env as Record<string, string>,
  ...devEnv,
  SERVER_PORT: backendPort,
  DATABASE_URL: process.env.E2E_DATABASE_URL ?? devEnv.DATABASE_URL ?? '',
  JWT_SECRET_KEY: 'e2e-test-secret-key-0123456789-abcdefghijklmnop',
};

export default defineConfig({
  testDir: './e2e',
  retries: 0,
  workers: 1,
  timeout: Number(process.env.E2E_TEST_TIMEOUT ?? 30_000),
  reporter: [['list']],
  use: {
    baseURL: `http://${host}:${frontendPort}`,
    actionTimeout: Number(process.env.E2E_ACTION_TIMEOUT ?? 10_000),
    navigationTimeout: Number(process.env.E2E_NAVIGATION_TIMEOUT ?? 15_000),
  },
  webServer: [
    {
      command: './mvnw -B -ntp -q -DskipTests package && java -jar target/onboarding.jar',
      cwd: resolve(root, 'backend'),
      env: backendEnv,
      url: `http://${host}:${backendPort}/actuator/health/readiness`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: 'npm run build && node dist/index.js',
      cwd: resolve(root, 'bff'),
      env: { ...(process.env as Record<string, string>), PORT: bffPort, BACKEND_URL: `http://${host}:${backendPort}`, NODE_ENV: 'development' },
      url: `http://${host}:${bffPort}/health/ready`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `npm run dev -- --host ${host} --port ${frontendPort} --strictPort`,
      cwd: here,
      env: { ...(process.env as Record<string, string>), BFF_PORT: bffPort },
      url: `http://${host}:${frontendPort}`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
