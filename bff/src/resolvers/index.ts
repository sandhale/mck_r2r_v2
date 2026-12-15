import { mergeResolvers } from '@graphql-tools/merge';
import { applicationResolvers } from './application.resolvers.js';
import { authResolvers } from './auth.resolvers.js';
import type { Resolvers } from '../__generated__/resolvers.js';

export const resolvers: Resolvers = mergeResolvers([applicationResolvers, authResolvers]);
