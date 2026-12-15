import { describe, expect, it } from 'vitest';
import { APP, fakeBackend, run } from './helpers.js';

const ID = APP.applicationId;
const AUTH = { authorization: 'Bearer tok-journey', 'x-correlation-id': 'journey-corr-0001' };

const DETAILS_INPUT = {
  applicationId: ID,
  givenName: 'Amara',
  familyName: 'Okafor',
  dateOfBirth: '1996-03-14',
  addresses: [{ line1: '12 Marlow Court', city: 'Leeds', postcode: 'LS1 4AP', countryCode: 'GB', fromDate: '2023-09-01' }],
  declarations: [{ declarationType: 'declaration-own-account', declaredValue: 'YES' }],
};

describe('BFF journey: full mutation chain against a stub backend', () => {
  it('create -> details -> identity -> screening makes exactly one REST write per mutation', async () => {
    const backend = fakeBackend({
      'POST /applications': { status: 201, body: APP },
      [`PUT /applications/${ID}/details`]: {
        body: { ...APP, lifecycleState: 'DETAILS_CAPTURED', eligibility: { isEligible: true, assessedAt: '2025-01-01T10:01:00Z' } },
      },
      [`POST /applications/${ID}/identity-verifications`]: {
        body: { verificationId: 'v1', verificationResult: 'PASSED', verifiedAt: '2025-01-01T10:02:00Z', fallbackAvailable: false },
      },
      [`POST /applications/${ID}/screenings`]: {
        body: { riskAssessmentId: 'r1', riskRating: 'HIGH', riskScore: 99, requiresEDD: true, assessedAt: '2025-01-01T10:03:00Z' },
      },
      [`GET /applications/${ID}`]: { body: { ...APP, lifecycleState: 'SCREENING' } },
    });
    const opts = { headers: AUTH };

    const created = await run(
      'mutation($i: CreateApplicationInput!){ createApplication(input:$i){ application { id lifecycleState } } }',
      backend,
      { ...opts, variables: { i: { productCode: 'CURRENT_STD' } } },
    );
    expect(created.errors).toBeUndefined();
    expect(created.data).toEqual({ createApplication: { application: { id: ID, lifecycleState: 'STARTED' } } });
    expect(backend.writes()).toHaveLength(1);

    const details = await run(
      'mutation($i: SubmitDetailsInput!){ submitDetails(input:$i){ application { id lifecycleState eligibility { isEligible } } } }',
      backend,
      { ...opts, variables: { i: DETAILS_INPUT } },
    );
    expect(details.errors).toBeUndefined();
    expect(details.data).toMatchObject({ submitDetails: { application: { lifecycleState: 'DETAILS_CAPTURED', eligibility: { isEligible: true } } } });
    expect(backend.writes()).toHaveLength(2);

    const identity = await run(
      'mutation($i: StartIdentityVerificationInput!){ startIdentityVerification(input:$i){ verification { verificationResult fallbackAvailable } application { lifecycleState } } }',
      backend,
      { ...opts, variables: { i: { applicationId: ID, digitalReference: 'ok-1' } } },
    );
    expect(identity.errors).toBeUndefined();
    expect(identity.data).toMatchObject({ startIdentityVerification: { verification: { verificationResult: 'PASSED', fallbackAvailable: false } } });
    expect(backend.writes()).toHaveLength(3);

    const screening = await run(
      'mutation($i: RunScreeningInput!){ runScreening(input:$i){ application { lifecycleState } } }',
      backend,
      { ...opts, variables: { i: { applicationId: ID, runReference: 'pep-1' } } },
    );
    expect(screening.errors).toBeUndefined();
    expect(screening.data).toEqual({ runScreening: { application: { lifecycleState: 'SCREENING' } } });
    // Four mutations, four writes; the extra calls are reads only.
    expect(backend.writes()).toHaveLength(4);
    expect(backend.calls.filter((c) => c.method !== 'GET' )).toHaveLength(4);

    // FR-004: the customer-facing schema carries no screening or risk result.
    expect(JSON.stringify(screening)).not.toMatch(/risk|score|requiresEDD|HIGH|sanction|pep/i);
    for (const c of backend.calls) {
      expect(c.headers.authorization).toBe('Bearer tok-journey');
      expect(c.url.startsWith('/api/v1/')).toBe(true);
    }
  });

  it('a failed digital check surfaces fallbackAvailable and then accepts one document write', async () => {
    const backend = fakeBackend({
      [`POST /applications/${ID}/identity-verifications`]: {
        body: { verificationId: 'v2', verificationResult: 'FAILED', verifiedAt: '2025-01-01T10:02:00Z', fallbackAvailable: true },
      },
      [`POST /applications/${ID}/identity-documents`]: {
        status: 201,
        body: { documentId: 'd1', documentType: 'PASSPORT', expiryDate: '2031-07-22' },
      },
      [`GET /applications/${ID}`]: { body: { ...APP, lifecycleState: 'IDENTITY_PENDING' } },
    });
    const failed = await run(
      'mutation($i: StartIdentityVerificationInput!){ startIdentityVerification(input:$i){ verification { verificationResult fallbackAvailable } application { lifecycleState } } }',
      backend,
      { headers: AUTH, variables: { i: { applicationId: ID, digitalReference: 'fail-1' } } },
    );
    expect(failed.data).toMatchObject({
      startIdentityVerification: { verification: { verificationResult: 'FAILED', fallbackAvailable: true }, application: { lifecycleState: 'IDENTITY_PENDING' } },
    });
    const doc = await run(
      'mutation($i: SubmitIdentityDocumentInput!){ submitIdentityDocument(input:$i){ document { documentType expiryDate } application { lifecycleState } } }',
      backend,
      { headers: AUTH, variables: { i: { applicationId: ID, documentType: 'PASSPORT', expiryDate: '2031-07-22', reference: 'photo-1' } } },
    );
    expect(doc.errors).toBeUndefined();
    expect(doc.data).toMatchObject({ submitIdentityDocument: { document: { documentType: 'PASSPORT' }, application: { lifecycleState: 'IDENTITY_PENDING' } } });
    expect(backend.writes()).toHaveLength(2);
  });

  it('a document type other than passport or licence is rejected by the schema before any backend call', async () => {
    const backend = fakeBackend({});
    const res = await run(
      'mutation($i: SubmitIdentityDocumentInput!){ submitIdentityDocument(input:$i){ document { id } } }',
      backend,
      { headers: AUTH, variables: { i: { applicationId: ID, documentType: 'UTILITY_BILL', expiryDate: '2031-07-22', reference: 'x' } } },
    );
    expect(res.errors).toBeDefined();
    expect(backend.calls).toHaveLength(0);
  });

  it.each([
    [409, 'CONFLICT', 'INVALID_STATE'],
    [403, 'FORBIDDEN', 'ACCESS_DENIED'],
    [404, 'NOT_FOUND', 'NOT_FOUND'],
    [400, 'BAD_USER_INPUT', 'VALIDATION_FAILED'],
  ])('maps a backend %i on a mutation to %s and passes the backend code through', async (status, code, backendCode) => {
    const backend = fakeBackend({
      [`POST /applications/${ID}/screenings`]: { status, body: { detail: 'reason', code: backendCode, correlationId: 'be-corr-0009' } },
    });
    const res = await run(
      'mutation($i: RunScreeningInput!){ runScreening(input:$i){ application { id } } }',
      backend,
      { headers: AUTH, variables: { i: { applicationId: ID, runReference: 'run-1' } } },
    );
    expect(res.errors![0]!.extensions).toMatchObject({ code, backendCode, correlationId: 'be-corr-0009' });
    expect(backend.writes()).toHaveLength(1);
  });

  it('a backend 502 gives a generic internal error with no upstream detail', async () => {
    const backend = fakeBackend({
      [`POST /applications/${ID}/screenings`]: { status: 502, body: { detail: 'sandbox-provider exploded at 10.0.0.5', code: 'SCREENING_PROVIDER_UNAVAILABLE' } },
    });
    const res = await run(
      'mutation($i: RunScreeningInput!){ runScreening(input:$i){ application { id } } }',
      backend,
      { headers: AUTH, variables: { i: { applicationId: ID, runReference: 'run-1' } } },
    );
    expect(res.errors![0]!.extensions).toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(JSON.stringify(res.errors)).not.toMatch(/sandbox|10\.0\.0\.5/);
  });
});
