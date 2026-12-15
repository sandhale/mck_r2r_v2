import { GraphQLDate, GraphQLDateTime } from 'graphql-scalars';
import type { Resolvers } from '../__generated__/resolvers.js';
import type { GraphQLContext } from '../context.js';
import type { BackendAddressInput } from '../datasources/backend-types.js';
import { toApplication, toDocument, toProduct, toVerification } from '../mappers/application.js';

/** Date scalars parse to Date; the backend wants YYYY-MM-DD. Pure format conversion, no rule. */
const day = (d: Date): string => d.toISOString().slice(0, 10);

/**
 * Re-reads the application after a write so the payload carries the changed entity for Apollo's cache.
 * The write has already succeeded, so a failing read nulls the field instead of failing the mutation.
 */
async function reload(ctx: GraphQLContext, id: string) {
  try {
    return toApplication(await ctx.dataSources.applications.getApplication(id));
  } catch {
    return null;
  }
}

export const applicationResolvers: Resolvers = {
  Date: GraphQLDate,
  DateTime: GraphQLDateTime,
  Query: {
    products: async (_p, _a, ctx) => (await ctx.dataSources.products.list()).map(toProduct),
    application: async (_p, { id }, ctx) => toApplication(await ctx.dataSources.applications.getApplication(id)),
  },
  Application: {
    product: async (app, _a, ctx) => {
      try {
        const found = (await ctx.dataSources.products.list()).find((p) => p.productCode === app.productCode);
        return found ? toProduct(found) : null;
      } catch {
        return null;
      }
    },
  },
  Mutation: {
    createApplication: async (_p, { input }, ctx) => ({
      application: toApplication(await ctx.dataSources.applications.create(input.productCode)),
    }),
    submitDetails: async (_p, { input }, ctx) => {
      const addresses: BackendAddressInput[] = input.addresses.map((a) => ({
        line1: a.line1,
        line2: a.line2 ?? null,
        city: a.city,
        postcode: a.postcode,
        countryCode: a.countryCode,
        fromDate: day(a.fromDate),
        toDate: a.toDate ? day(a.toDate) : null,
      }));
      const saved = await ctx.dataSources.applications.submitDetails(input.applicationId, {
        givenName: input.givenName,
        familyName: input.familyName,
        dateOfBirth: day(input.dateOfBirth),
        addresses,
        declarations: input.declarations.map((d) => ({
          declarationType: d.declarationType,
          declaredValue: d.declaredValue,
        })),
      });
      return { application: toApplication(saved) };
    },
    startIdentityVerification: async (_p, { input }, ctx) => {
      const verification = await ctx.dataSources.applications.startIdentityVerification(
        input.applicationId,
        input.digitalReference,
      );
      return { verification: toVerification(verification), application: await reload(ctx, input.applicationId) };
    },
    submitIdentityDocument: async (_p, { input }, ctx) => {
      const document = await ctx.dataSources.applications.submitIdentityDocument(input.applicationId, {
        documentType: input.documentType,
        expiryDate: day(input.expiryDate),
        reference: input.reference,
      });
      return { document: toDocument(document), application: await reload(ctx, input.applicationId) };
    },
    runScreening: async (_p, { input }, ctx) => {
      // The assessment is retained by the backend and deliberately discarded here (FR-004: no customer screen).
      await ctx.dataSources.applications.runScreening(input.applicationId, input.runReference);
      return { application: await reload(ctx, input.applicationId) };
    },
  },
};
