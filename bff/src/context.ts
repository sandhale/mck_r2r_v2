import { randomUUID } from 'node:crypto';
import type { Config } from './config.js';
import { ApplicationApi } from './datasources/application-api.js';
import { AuthApi } from './datasources/auth-api.js';
import { pickForwardedHeaders } from './datasources/base-api.js';
import type { DataSourceOptions } from './datasources/base-api.js';
import { ProductApi } from './datasources/product-api.js';

export interface GraphQLContext {
  correlationId: string;
  dataSources: {
    auth: AuthApi;
    products: ProductApi;
    applications: ApplicationApi;
  };
}

export interface ContextInput {
  /** Inbound HTTP headers, lower-case names (Node's IncomingHttpHeaders). */
  headers: Readonly<Record<string, string | string[] | undefined>>;
  /** Socket address of the caller; appended to X-Forwarded-For. */
  remoteAddress?: string | undefined;
}

const CORRELATION_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Reuses a well-formed inbound X-Correlation-ID, otherwise mints one. */
export function resolveCorrelationId(inbound: string | string[] | undefined): string {
  const value = Array.isArray(inbound) ? inbound[0] : inbound;
  return value && CORRELATION_ID.test(value) ? value : randomUUID();
}

/** The one context factory. Data sources are created per request so no cache is shared between users. */
export function buildContext(config: Config, input: ContextInput, fetchImpl?: typeof fetch): GraphQLContext {
  const correlationId = resolveCorrelationId(input.headers['x-correlation-id']);
  const headers = pickForwardedHeaders(input.headers);
  if (input.remoteAddress) {
    headers['x-forwarded-for'] = headers['x-forwarded-for']
      ? `${headers['x-forwarded-for']}, ${input.remoteAddress}`
      : input.remoteAddress;
  }
  headers['x-correlation-id'] = correlationId;
  const options: DataSourceOptions = {
    backendUrl: config.backendUrl,
    timeoutMs: config.backendTimeoutMs,
    headers,
    correlationId,
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
  };
  return {
    correlationId,
    dataSources: {
      auth: new AuthApi(options),
      products: new ProductApi(options),
      applications: new ApplicationApi(options),
    },
  };
}
