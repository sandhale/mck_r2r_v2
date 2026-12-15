import { describe, expect, it, vi } from 'vitest';
import { applicationResolvers } from '../src/resolvers/application.resolvers.js';
import type { GraphQLContext } from '../src/context.js';
import type { ApplicationApi } from '../src/datasources/application-api.js';
import type { ProductApi } from '../src/datasources/product-api.js';
import { APP, PRODUCTS } from './helpers.js';

function ctx(overrides: Partial<Record<keyof ApplicationApi, ReturnType<typeof vi.fn>>> = {}, products: unknown = PRODUCTS) {
  const applications: Record<string, ReturnType<typeof vi.fn>> = {
    create: vi.fn().mockResolvedValue(APP),
    getApplication: vi.fn().mockResolvedValue({ ...APP, lifecycleState: 'SCREENING' }),
    submitDetails: vi.fn().mockResolvedValue({ ...APP, lifecycleState: 'DETAILS_CAPTURED', eligibility: { isEligible: true, assessedAt: '2025-01-01T10:01:00Z' } }),
    startIdentityVerification: vi.fn().mockResolvedValue({ verificationId: 'v1', verificationResult: 'FAILED', verifiedAt: '2025-01-01T10:02:00Z', fallbackAvailable: true }),
    submitIdentityDocument: vi.fn().mockResolvedValue({ documentId: 'd1', documentType: 'PASSPORT', expiryDate: '2030-01-01' }),
    runScreening: vi.fn().mockResolvedValue({ riskRating: 'HIGH', riskScore: 90, requiresEDD: true }),
    ...overrides,
  };
  const productApi = { list: vi.fn().mockResolvedValue(products) };
  const context = { correlationId: 'c', dataSources: { applications, products: productApi, auth: {} } } as unknown as GraphQLContext;
  return { context, applications, productApi };
}

// Resolver fields are plain functions here; call them directly like Apollo would.
type Fn = (parent: unknown, args: unknown, ctx: GraphQLContext, info: unknown) => Promise<Record<string, unknown>>;
const mutation = (name: string): Fn => (applicationResolvers.Mutation as unknown as Record<string, Fn>)[name]!;
const query = (name: string): Fn => (applicationResolvers.Query as unknown as Record<string, Fn>)[name]!;

describe('application resolvers (fake data sources)', () => {
  it('maps backend applicationId to id', async () => {
    const { context } = ctx();
    const r = await mutation('createApplication')({}, { input: { productCode: 'CURRENT_STD' } }, context, {});
    expect(r).toEqual({ application: expect.objectContaining({ id: APP.applicationId, lifecycleState: 'STARTED' }) });
  });

  it('submitDetails converts Date scalars to YYYY-MM-DD and makes one write', async () => {
    const { context, applications } = ctx();
    const input = {
      applicationId: APP.applicationId,
      givenName: 'A',
      familyName: 'B',
      dateOfBirth: new Date('1990-05-06T00:00:00Z'),
      addresses: [{ line1: 'l', city: 'c', postcode: 'p', countryCode: 'GB', fromDate: new Date('2020-01-02T00:00:00Z') }],
      declarations: [{ declarationType: 'OWN_ACCOUNT', declaredValue: 'YES' }],
    };
    const r = await mutation('submitDetails')({}, { input }, context, {});
    expect(applications.submitDetails).toHaveBeenCalledTimes(1);
    expect(applications.submitDetails!.mock.calls[0]![1]).toMatchObject({
      dateOfBirth: '1990-05-06',
      addresses: [{ fromDate: '2020-01-02', toDate: null, line2: null }],
    });
    expect(r.application).toMatchObject({ lifecycleState: 'DETAILS_CAPTURED', eligibility: { isEligible: true } });
  });

  it('runScreening discards the assessment and returns only the re-read application', async () => {
    const { context, applications } = ctx();
    const r = await mutation('runScreening')({}, { input: { applicationId: APP.applicationId, runReference: 'r' } }, context, {});
    expect(applications.runScreening).toHaveBeenCalledTimes(1);
    expect(Object.keys(r)).toEqual(['application']);
    expect(JSON.stringify(r)).not.toMatch(/HIGH|riskScore|EDD/);
    expect(r.application).toMatchObject({ lifecycleState: 'SCREENING' });
  });

  it('a failing re-read after a successful write nulls application instead of failing the mutation', async () => {
    const { context } = ctx({ getApplication: vi.fn().mockRejectedValue(new Error('boom')) });
    const r = await mutation('startIdentityVerification')({}, { input: { applicationId: APP.applicationId, digitalReference: 'x' } }, context, {});
    expect(r.application).toBeNull();
    expect(r.verification).toMatchObject({ id: 'v1', fallbackAvailable: true });
  });

  it('Query.application propagates data source errors (no catch/rethrow)', async () => {
    const err = new Error('nope');
    const { context } = ctx({ getApplication: vi.fn().mockRejectedValue(err) });
    await expect(query('application')({}, { id: 'x' }, context, {})).rejects.toBe(err);
  });

  it('Application.product resolves from the product list and tolerates lookup failure', async () => {
    const productField = (applicationResolvers.Application as unknown as { product: Fn }).product;
    const okCtx = ctx().context;
    expect(await productField({ productCode: 'CURRENT_STD' }, {}, okCtx, {})).toMatchObject({ id: 'CURRENT_STD', name: 'Current Account' });
    expect(await productField({ productCode: 'NOPE' }, {}, okCtx, {})).toBeNull();
    const bad = ctx();
    (bad.context.dataSources.products as unknown as ProductApi).list = vi.fn().mockRejectedValue(new Error('x'));
    expect(await productField({ productCode: 'CURRENT_STD' }, {}, bad.context, {})).toBeNull();
  });
});
