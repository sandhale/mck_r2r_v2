import { defineConfig } from '@playwright/test';

// The frontend talks GraphQL to the BFF (/graphql); the guard watches that path too.
process.env.E2E_API_PATH = process.env.E2E_API_PATH || '/graphql';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173', headless: true },
});
