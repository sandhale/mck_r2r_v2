import type { Resolvers } from '../__generated__/resolvers.js';

export const authResolvers: Resolvers = {
  Query: {
    me: async (_p, _a, ctx) => {
      // An anonymous caller gets null; the backend rejects an absent or invalid token with 401.
      try {
        return await ctx.dataSources.auth.me();
      } catch (error) {
        if (isUnauthenticated(error)) return null;
        throw error;
      }
    },
  },
  Mutation: {
    login: (_p, { input }, ctx) => ctx.dataSources.auth.login(input.email, input.password),
    logout: async (_p, _a, ctx) => {
      await ctx.dataSources.auth.logout();
      return { success: true };
    },
  },
};

function isUnauthenticated(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('extensions' in error)) return false;
  const ext = (error as { extensions?: { code?: unknown } }).extensions;
  return ext?.code === 'UNAUTHENTICATED';
}
