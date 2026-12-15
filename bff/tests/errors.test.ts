import { describe, expect, it } from 'vitest';
import { codeForStatus, formatError, GENERIC_MESSAGE, toGraphQLError } from '../src/errors.js';

const table: [number, string][] = [
  [400, 'BAD_USER_INPUT'],
  [401, 'UNAUTHENTICATED'],
  [403, 'FORBIDDEN'],
  [404, 'NOT_FOUND'],
  [409, 'CONFLICT'],
  [429, 'RATE_LIMITED'],
  [500, 'INTERNAL_SERVER_ERROR'],
  [502, 'INTERNAL_SERVER_ERROR'],
  [503, 'INTERNAL_SERVER_ERROR'],
  [504, 'INTERNAL_SERVER_ERROR'],
  [0, 'INTERNAL_SERVER_ERROR'],
  [422, 'BAD_USER_INPUT'],
];

describe('error mapping table', () => {
  it.each(table)('maps backend status %i to %s', (status, code) => {
    expect(codeForStatus(status)).toBe(code);
    expect(toGraphQLError(status, undefined, 'cid-12345678').extensions.code).toBe(code);
  });

  it('passes backendCode, correlationId and fieldErrors for 4xx', () => {
    const e = toGraphQLError(
      400,
      { detail: 'bad', code: 'VALIDATION_FAILED', correlationId: 'abc-12345', errors: [{ field: 'givenName', message: 'required' }] },
      'fallback-1',
    );
    expect(e.message).toBe('bad');
    expect(e.extensions).toMatchObject({
      backendCode: 'VALIDATION_FAILED',
      correlationId: 'abc-12345',
      fieldErrors: [{ field: 'givenName', message: 'required' }],
    });
  });

  it('hides detail and fieldErrors for 5xx and falls back to the request correlation id', () => {
    const e = toGraphQLError(500, { detail: 'SQL exploded at Foo.java:12', errors: [{ field: 'x', message: 'y' }] }, 'req-corr-1');
    expect(e.message).toBe(GENERIC_MESSAGE);
    expect(JSON.stringify(e.extensions)).not.toContain('SQL');
    expect(e.extensions.fieldErrors).toEqual([]);
    expect(e.extensions.correlationId).toBe('req-corr-1');
  });

  it('formatError replaces uncoded errors with the generic message and strips stack traces', () => {
    const out = formatError({ message: 'secret internals', extensions: { stacktrace: ['at x'] } }, true);
    expect(out.message).toBe(GENERIC_MESSAGE);
    expect(out.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    const kept = formatError({ message: 'nope', extensions: { code: 'NOT_FOUND', stacktrace: ['x'] } }, false);
    expect(kept.message).toBe('nope');
    expect(kept.extensions).toEqual({ code: 'NOT_FOUND' });
  });
});
