import { printSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { buildServer, buildSchema } from '../src/server.js';
import { testConfig } from './helpers.js';

describe('schema', () => {
  const schema = buildSchema();

  it('has no Subscription and the agreed root operations', () => {
    expect(schema.getSubscriptionType()).toBeUndefined();
    expect(Object.keys(schema.getQueryType()!.getFields()).sort()).toEqual(['application', 'me', 'products']);
    expect(Object.keys(schema.getMutationType()!.getFields()).sort()).toEqual([
      'createApplication',
      'login',
      'logout',
      'runScreening',
      'startIdentityVerification',
      'submitDetails',
      'submitIdentityDocument',
    ]);
  });

  it('exposes no screening or risk results anywhere (FR-004: no customer screen)', () => {
    const sdl = printSchema(schema);
    const forbidden = /sanction|pep\b|adverse|riskRating|riskScore|requiresEDD|riskAssessment|screeningResult/i;
    const names: string[] = [];
    for (const type of Object.values(schema.getTypeMap())) {
      if (type.name.startsWith('__')) continue;
      names.push(type.name);
      if ('getFields' in type) names.push(...Object.keys(type.getFields() as Record<string, unknown>));
    }
    expect(names.filter((n) => forbidden.test(n))).toEqual([]);
    expect(sdl).not.toMatch(/Screening(Result|Outcome)/);
    const payload = schema.getType('RunScreeningPayload');
    expect(payload && 'getFields' in payload ? Object.keys(payload.getFields()) : []).toEqual(['application']);
  });

  it('mutation payloads carry the changed entity with an id', () => {
    for (const [type, field] of [
      ['SubmitDetailsPayload', 'application'],
      ['StartIdentityVerificationPayload', 'verification'],
      ['StartIdentityVerificationPayload', 'application'],
      ['RunScreeningPayload', 'application'],
    ] as const) {
      const t = schema.getType(type);
      expect(t && 'getFields' in t ? Object.keys(t.getFields()) : []).toContain(field);
    }
  });
});

describe('introspection flag', () => {
  async function introspect(env: string) {
    const server = buildServer(testConfig({ NODE_ENV: env }));
    await server.start();
    try {
      const res = await server.executeOperation(
        { query: '{ __schema { queryType { name } } }' },
        { contextValue: {} as never },
      );
      return res.body.kind === 'single' ? res.body.singleResult : undefined;
    } finally {
      await server.stop();
    }
  }

  it('is enabled outside production', async () => {
    const r = await introspect('development');
    expect(r?.errors).toBeUndefined();
    expect(r?.data).toEqual({ __schema: { queryType: { name: 'Query' } } });
  });

  it('is disabled in production', async () => {
    const r = await introspect('production');
    expect(r?.errors?.length).toBeGreaterThan(0);
  });
});
