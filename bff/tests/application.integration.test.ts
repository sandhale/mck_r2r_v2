import { describe, expect, it } from 'vitest';
import { APP, fakeBackend, PRODUCTS, run } from './helpers.js';

const AUTH = { authorization: 'Bearer tok-123', 'x-correlation-id': 'corr-12345678', traceparent: '00-abc-def-01', 'accept-language': 'en-GB', 'idempotency-key': 'idem-1' };

describe('BFF -> backend integration (mocked backend HTTP)', () => {
  it('forwards the allow-listed headers only and targets /api/v1', async () => {
    const backend = fakeBackend({ 'POST /applications': { status: 201, body: APP } });
    const res = await run(
      'mutation($i: CreateApplicationInput!){ createApplication(input:$i){ application { id lifecycleState } } }',
      backend,
      {
        variables: { i: { productCode: 'CURRENT_STD' } },
        headers: { ...AUTH, cookie: 'session=evil', 'x-custom': 'nope', host: 'attacker' },
      },
    );
    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ createApplication: { application: { id: APP.applicationId, lifecycleState: 'STARTED' } } });
    const call = backend.calls[0]!;
    expect(call.url).toBe('/api/v1/applications');
    expect(call.headers).toMatchObject({
      authorization: 'Bearer tok-123',
      'x-correlation-id': 'corr-12345678',
      traceparent: '00-abc-def-01',
      'accept-language': 'en-GB',
      'idempotency-key': 'idem-1',
    });
    expect(call.headers.cookie).toBeUndefined();
    expect(call.headers['x-custom']).toBeUndefined();
    expect(call.headers.host).toBeUndefined();
    expect(call.body).toEqual({ productCode: 'CURRENT_STD' });
  });

  it('generates a correlation id when none is supplied', async () => {
    const backend = fakeBackend({ 'GET /products': { body: PRODUCTS } });
    await run('{ products { id name productType } }', backend);
    expect(backend.calls[0]!.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('submitDetails makes exactly one write (PUT) and no other call', async () => {
    const backend = fakeBackend({ [`PUT /applications/${APP.applicationId}/details`]: { body: { ...APP, lifecycleState: 'DETAILS_CAPTURED' } } });
    const res = await run(
      `mutation($i: SubmitDetailsInput!){ submitDetails(input:$i){ application { id lifecycleState } } }`,
      backend,
      {
        variables: {
          i: {
            applicationId: APP.applicationId, givenName: 'A', familyName: 'B', dateOfBirth: '1990-05-06',
            addresses: [{ line1: 'l', city: 'c', postcode: 'p', countryCode: 'GB', fromDate: '2020-01-02' }],
            declarations: [{ declarationType: 'OWN_ACCOUNT', declaredValue: 'YES' }],
          },
        },
        headers: AUTH,
      },
    );
    expect(res.errors).toBeUndefined();
    expect(backend.calls).toHaveLength(1);
    expect(backend.writes()).toHaveLength(1);
    expect(backend.calls[0]!.body).toMatchObject({ dateOfBirth: '1990-05-06', addresses: [{ fromDate: '2020-01-02' }] });
  });

  it('identity and screening mutations do ONE write then ONE GET', async () => {
    const id = APP.applicationId;
    const backend = fakeBackend({
      [`POST /applications/${id}/identity-verifications`]: { body: { verificationId: 'v1', verificationResult: 'FAILED', verifiedAt: '2025-01-01T10:00:00Z', fallbackAvailable: true } },
      [`POST /applications/${id}/screenings`]: { body: { riskAssessmentId: 'r1', riskRating: 'HIGH', riskScore: 99, requiresEDD: true, assessedAt: '2025-01-01T10:00:00Z' } },
      [`GET /applications/${id}`]: { body: { ...APP, lifecycleState: 'SCREENING' } },
    });
    const idv = await run(
      'mutation($i: StartIdentityVerificationInput!){ startIdentityVerification(input:$i){ verification { id verificationResult fallbackAvailable } application { id lifecycleState } } }',
      backend,
      { variables: { i: { applicationId: id, digitalReference: 'ref' } } },
    );
    expect(idv.errors).toBeUndefined();
    expect(idv.data).toMatchObject({ startIdentityVerification: { verification: { id: 'v1', verificationResult: 'FAILED', fallbackAvailable: true } } });
    expect(backend.calls.map((c) => c.method)).toEqual(['POST', 'GET']);

    const scr = await run('mutation($i: RunScreeningInput!){ runScreening(input:$i){ application { id lifecycleState } } }', backend, {
      variables: { i: { applicationId: id, runReference: 'pep-1' } },
    });
    expect(scr.errors).toBeUndefined();
    expect(scr.data).toEqual({ runScreening: { application: { id, lifecycleState: 'SCREENING' } } });
    expect(JSON.stringify(scr)).not.toMatch(/HIGH|riskScore|EDD/);
    expect(backend.calls.slice(2).map((c) => c.method)).toEqual(['POST', 'GET']);
  });

  it('never retries a failed write', async () => {
    const backend = fakeBackend({ 'POST /applications': new Error('ECONNRESET') });
    const res = await run('mutation{ createApplication(input:{productCode:"X"}){ application { id } } }', backend);
    expect(res.errors?.[0]?.extensions?.code).toBe('INTERNAL_SERVER_ERROR');
    expect(backend.calls).toHaveLength(1);
  });

  it('retries a GET once on a connection error', async () => {
    const backend = fakeBackend({ 'GET /products': [new Error('ECONNRESET'), { body: PRODUCTS }] });
    const res = await run('{ products { id } }', backend);
    expect(res.errors).toBeUndefined();
    expect(backend.calls).toHaveLength(2);
  });

  it('does not retry a GET that got an HTTP error response', async () => {
    const backend = fakeBackend({ 'GET /products': { status: 500, body: { detail: 'x' } } });
    await run('{ products { id } }', backend);
    expect(backend.calls).toHaveLength(1);
  });

  it('hides 5xx detail but keeps correlationId and backendCode', async () => {
    const backend = fakeBackend({
      'GET /products': { status: 500, body: { detail: 'NPE at com.r2r.Secret.java:42', code: 'INTERNAL_ERROR', correlationId: 'be-corr-0001' } },
    });
    const res = await run('{ products { id } }', backend);
    const err = res.errors![0]!;
    expect(err.message).not.toMatch(/NPE|Secret/);
    expect(JSON.stringify(res.errors)).not.toMatch(/NPE|Secret/);
    expect(err.extensions).toMatchObject({ code: 'INTERNAL_SERVER_ERROR', backendCode: 'INTERNAL_ERROR', correlationId: 'be-corr-0001' });
  });

  it.each([
    [400, 'BAD_USER_INPUT'],
    [401, 'UNAUTHENTICATED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [429, 'RATE_LIMITED'],
  ])('maps backend %i problem+json to %s with detail, backendCode and fieldErrors', async (status, code) => {
    const backend = fakeBackend({
      [`GET /applications/${APP.applicationId}`]: { status, body: { detail: 'plain reason', code: 'B_CODE', correlationId: 'be-corr-0002', errors: [{ field: 'f', message: 'm' }] } },
    });
    const res = await run(`{ application(id:"${APP.applicationId}") { id } }`, backend);
    expect(res.errors![0]!.message).toBe('plain reason');
    expect(res.errors![0]!.extensions).toMatchObject({ code, backendCode: 'B_CODE', correlationId: 'be-corr-0002', fieldErrors: [{ field: 'f', message: 'm' }] });
  });

  it('login maps the backend response; me returns null on 401; logout handles 204', async () => {
    const backend = fakeBackend({
      'POST /auth/login': { body: { token: 't', expiresAt: '2025-01-01T11:00:00Z', user: { id: 'u1', email: 'a@r2r.test', displayName: 'A', role: 'APPLICANT' } } },
      'GET /auth/me': { status: 401, body: { code: 'UNAUTHORIZED', detail: 'no' } },
      'POST /auth/logout': { status: 204 },
    });
    const login = await run('mutation{ login(input:{email:"a@r2r.test",password:"p"}){ token expiresAt user { id email } } }', backend);
    expect(login.errors).toBeUndefined();
    expect(login.data).toMatchObject({ login: { token: 't', user: { id: 'u1' } } });
    expect((await run('{ me { id } }', backend)).data).toEqual({ me: null });
    const out = await run('mutation{ logout { success } }', backend, { headers: AUTH });
    expect(out.errors).toBeUndefined();
    expect(out.data).toEqual({ logout: { success: true } });
  });

  it('Application.product is filled from the product list', async () => {
    const backend = fakeBackend({
      [`GET /applications/${APP.applicationId}`]: { body: APP },
      'GET /products': { body: PRODUCTS },
    });
    const res = await run(`{ application(id:"${APP.applicationId}") { id product { name productType } eligibility { isEligible } } }`, backend);
    expect(res.errors).toBeUndefined();
    expect(res.data).toEqual({ application: { id: APP.applicationId, product: { name: 'Current Account', productType: 'CURRENT' }, eligibility: null } });
  });
});
