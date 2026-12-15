import type { AddressInfo } from 'node:net';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { fakeBackend, testConfig } from './helpers.js';

let http: Server | undefined;
let stop: (() => Promise<void>) | undefined;

async function start(backend: ReturnType<typeof fakeBackend>) {
  const app = await buildApp(testConfig(), { fetch: backend.fetch });
  http = createServer(app.express);
  await new Promise<void>((r) => http!.listen(0, '127.0.0.1', r));
  stop = async () => {
    await app.apollo.stop();
    await new Promise<void>((r) => http!.close(() => r()));
  };
  return `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
}

afterEach(async () => {
  await stop?.();
  stop = undefined;
});

describe('health', () => {
  it('/health is unconditional', async () => {
    const base = await start(fakeBackend({}));
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'UP' });
  });

  it('/health/ready calls the backend readiness endpoint', async () => {
    const backend = fakeBackend({ 'GET /actuator/health/readiness': { body: { status: 'UP' } } });
    const base = await start(backend);
    const res = await fetch(`${base}/health/ready`);
    expect(res.status).toBe(200);
    expect(backend.calls[0]?.url).toBe('/actuator/health/readiness');
  });

  it('/health/ready is 503 when the backend is not ready or unreachable', async () => {
    const down = await start(fakeBackend({ 'GET /actuator/health/readiness': { status: 503, body: {} } }));
    expect((await fetch(`${down}/health/ready`)).status).toBe(503);
    await stop?.();
    const gone = await start(fakeBackend({ 'GET /actuator/health/readiness': new Error('ECONNREFUSED') }));
    expect((await fetch(`${gone}/health/ready`)).status).toBe(503);
  });

  it('serves /graphql over HTTP with CSRF prevention on', async () => {
    const base = await start(fakeBackend({}));
    const ok = await fetch(`${base}/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: '{ __typename }' }),
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ data: { __typename: 'Query' } });
    const csrf = await fetch(`${base}/graphql?query=%7B__typename%7D`);
    expect(csrf.status).toBe(400);
  });
});

describe('config', () => {
  it('requires BACKEND_URL', () => {
    expect(() => loadConfig({})).toThrow(/BACKEND_URL/);
  });
  it('defaults CORS_ORIGINS to empty and parses lists', () => {
    expect(loadConfig({ BACKEND_URL: 'http://b:1' }).corsOrigins).toEqual([]);
    expect(loadConfig({ BACKEND_URL: 'http://b:1/', CORS_ORIGINS: 'http://a, http://b' })).toMatchObject({
      corsOrigins: ['http://a', 'http://b'],
      backendUrl: 'http://b:1',
    });
  });
});
