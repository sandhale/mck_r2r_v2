import { GraphQLError } from 'graphql';

export type ErrorCode =
  | 'BAD_USER_INPUT'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_SERVER_ERROR';

/** The single backend status -> GraphQL error code table (TC 7.3). */
const STATUS_CODES: Readonly<Record<number, ErrorCode>> = {
  400: 'BAD_USER_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

export const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export interface FieldError {
  field: string;
  message: string;
}

/** RFC 9457 body as sent by the backend's GlobalExceptionHandler; every field optional on purpose. */
export interface BackendProblem {
  title?: string;
  detail?: string;
  code?: string;
  correlationId?: string;
  errors?: { field?: string; message?: string }[];
}

export function codeForStatus(status: number): ErrorCode {
  const mapped = STATUS_CODES[status];
  if (mapped) return mapped;
  if (status >= 400 && status < 500) return 'BAD_USER_INPUT';
  return 'INTERNAL_SERVER_ERROR';
}

/** status 0 means no HTTP response (timeout, connection failure). */
export function toGraphQLError(
  status: number,
  problem: BackendProblem | undefined,
  correlationId: string,
  cause?: unknown,
): GraphQLError {
  const code = status === 0 ? 'INTERNAL_SERVER_ERROR' : codeForStatus(status);
  const internal = code === 'INTERNAL_SERVER_ERROR';
  const message = internal ? GENERIC_MESSAGE : (problem?.detail ?? problem?.title ?? 'Request rejected.');
  const fieldErrors: FieldError[] = internal
    ? []
    : (problem?.errors ?? []).map((e) => ({ field: e.field ?? '', message: e.message ?? '' }));
  return new GraphQLError(message, {
    ...(cause === undefined ? {} : { originalError: cause instanceof Error ? cause : new Error(String(cause)) }),
    extensions: {
      code,
      status,
      backendCode: problem?.code ?? null,
      correlationId: problem?.correlationId ?? correlationId,
      fieldErrors,
    },
  });
}

/** Strips internals from anything that is not already a mapped GraphQLError. */
export function formatError<T extends { message: string; extensions?: Record<string, unknown> | undefined }>(
  formatted: T,
  isProduction: boolean,
): T {
  const code = formatted.extensions?.code;
  const internal = code === 'INTERNAL_SERVER_ERROR' || code === undefined;
  const extensions: Record<string, unknown> = { ...(formatted.extensions ?? {}) };
  delete extensions.stacktrace;
  if (!internal) return { ...formatted, extensions };
  const out: T & { locations?: unknown } = {
    ...formatted,
    message: GENERIC_MESSAGE,
    extensions: { ...extensions, code: 'INTERNAL_SERVER_ERROR' },
  };
  if (isProduction) delete out.locations;
  return out;
}
