import { vi } from 'vitest';
import { buildContext } from '../src/context.js';
import { loadConfig } from '../src/config.js';
import type { Config } from '../src/config.js';
import { buildServer } from '../src/server.js';

export function testConfig(extra: Record<string, string> = {}): Config {
  return loadConfig({ BACKEND_URL: 'http://backend.test:8080', NODE_ENV: 'test', LOG_LEVEL: 'silent', ...extra });
}

export interface Recorded {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: unknown;
}

type Reply = { status?: number; body?: unknown; contentType?: string } | Error;

/** A fake backend: routes "METHOD /path" (relative to /api/v1) to canned replies and records every call. */
export function fakeBackend(routes: Record<string, Reply | Reply[]>) {
  const calls: Recorded[] = [];
  const queues = new Map<string, Reply[]>();
  for (const [k, v] of Object.entries(routes)) queues.set(k, Array.isArray(v) ? [...v] : [v]);
  const fn = vi.fn(async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input.toString() : input.url);
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    const raw = typeof init?.body === 'string' ? init.body : undefined;
    calls.push({ method, url: url.pathname + url.search, headers, body: raw ? JSON.parse(raw) : undefined });
    const key = `${method} ${url.pathname.replace('/api/v1', '')}`;
    const queue = queues.get(key);
    if (!queue) return new Response(JSON.stringify({ code: 'UNMOCKED', detail: key }), { status: 599 });
    const reply = queue.length > 1 ? queue.shift()! : queue[0]!;
    if (reply instanceof Error) throw reply;
    const status = reply.status ?? 200;
    if (status === 204) return new Response(null, { status });
    return new Response(JSON.stringify(reply.body ?? {}), {
      status,
      headers: { 'content-type': reply.contentType ?? (status >= 400 ? 'application/problem+json' : 'application/json') },
    });
  });
  return { fetch: fn as unknown as typeof fetch, fn, calls, writes: () => calls.filter((c) => c.method !== 'GET') };
}

/** Runs one operation through the real server, schema, resolvers and data sources. */
export async function run(
  query: string,
  backend: ReturnType<typeof fakeBackend>,
  options: { variables?: Record<string, unknown>; headers?: Record<string, string>; config?: Config } = {},
) {
  const config = options.config ?? testConfig();
  const server = buildServer(config);
  await server.start();
  try {
    const contextValue = buildContext(config, { headers: options.headers ?? {} }, backend.fetch);
    const res = await server.executeOperation(
      { query, ...(options.variables ? { variables: options.variables } : {}) },
      { contextValue },
    );
    if (res.body.kind !== 'single') throw new Error('expected single result');
    return res.body.singleResult;
  } finally {
    await server.stop();
  }
}

export const APP = {
  applicationId: '11111111-1111-4111-8111-111111111111',
  productCode: 'CURRENT_STD',
  lifecycleState: 'STARTED',
  createdAt: '2025-01-01T10:00:00Z',
  updatedAt: '2025-01-01T10:00:00Z',
  version: 0,
};
export const PRODUCTS = [{ productCode: 'CURRENT_STD', productType: 'CURRENT', name: 'Current Account', riskBand: 'LOW' }];
