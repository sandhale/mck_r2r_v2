import { RESTDataSource } from '@apollo/datasource-rest';
import type { AugmentedRequest, DataSourceFetchResult, DataSourceRequest } from '@apollo/datasource-rest';
import type { GraphQLError } from 'graphql';
import { toGraphQLError } from '../errors.js';
import type { BackendProblem } from '../errors.js';

export const API_PREFIX = '/api/v1';

/** The only inbound headers forwarded to the backend (lower-case). Never cookies, never anything else. */
export const FORWARDED_HEADERS = [
  'authorization',
  'x-correlation-id',
  'traceparent',
  'x-forwarded-for',
  'accept-language',
  'idempotency-key',
] as const;

export interface DataSourceOptions {
  backendUrl: string;
  timeoutMs: number;
  /** Allow-listed headers already extracted from the inbound request (lower-case names). */
  headers: Readonly<Record<string, string>>;
  correlationId: string;
  fetch?: typeof fetch;
}

/** Picks the allow-listed headers out of an inbound header bag. */
export function pickForwardedHeaders(
  inbound: Readonly<Record<string, string | string[] | undefined>>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of FORWARDED_HEADERS) {
    const raw = inbound[name];
    const value = Array.isArray(raw) ? raw.join(', ') : raw;
    if (value) out[name] = value;
  }
  return out;
}

function isProblem(body: unknown): body is BackendProblem {
  return typeof body === 'object' && body !== null;
}

/**
 * One backend domain per subclass. Built per request (see context.ts), so the response cache is never shared
 * between users. Writes are attempted exactly once; a GET may be retried once on a connection error.
 */
export abstract class BaseApi extends RESTDataSource {
  override baseURL: string;
  private readonly opts: DataSourceOptions;

  constructor(opts: DataSourceOptions) {
    super(opts.fetch ? { fetch: opts.fetch } : {});
    this.opts = opts;
    this.baseURL = `${opts.backendUrl}${API_PREFIX}`;
  }

  /** `new URL('/x', base)` would drop /api/v1, so join explicitly: paths are relative to the API prefix. */
  protected override resolveURL(path: string): URL {
    return new URL(`${this.baseURL}${path.startsWith('/') ? path : `/${path}`}`);
  }

  protected override willSendRequest(_path: string, request: AugmentedRequest): void {
    for (const [name, value] of Object.entries(this.opts.headers)) {
      request.headers[name] = value;
    }
    request.headers['x-correlation-id'] = this.opts.correlationId;
    request.headers['accept'] = 'application/json, application/problem+json';
    request.signal = AbortSignal.timeout(this.opts.timeoutMs);
  }

  protected override async errorFromResponse(args: {
    response: Response;
    parsedBody: unknown;
  }): Promise<GraphQLError> {
    const problem = isProblem(args.parsedBody) ? args.parsedBody : undefined;
    return toGraphQLError(args.response.status, problem, this.opts.correlationId);
  }

  override async fetch<TResult>(
    path: string,
    incomingRequest?: DataSourceRequest,
  ): Promise<DataSourceFetchResult<TResult>> {
    const isGet = (incomingRequest?.method ?? 'GET') === 'GET';
    const attempts = isGet ? 2 : 1;
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await super.fetch<TResult>(path, incomingRequest);
      } catch (error) {
        lastError = error;
        if (!isTransportError(error)) throw error;
      }
    }
    throw toGraphQLError(0, undefined, this.opts.correlationId, lastError);
  }
}

/** A failure that produced no HTTP response: refused connection, reset, DNS, timeout. */
function isTransportError(error: unknown): boolean {
  return !(typeof error === 'object' && error !== null && 'extensions' in error);
}
