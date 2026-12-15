import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApolloServer } from '@apollo/server';
import type { ApolloServerPlugin } from '@apollo/server';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { makeExecutableSchema } from '@graphql-tools/schema';
import type { GraphQLSchema } from 'graphql';
import type { Config } from './config.js';
import type { GraphQLContext } from './context.js';
import { formatError } from './errors.js';
import { resolvers } from './resolvers/index.js';

const schemaDir = join(dirname(fileURLToPath(import.meta.url)), 'schema');

/** Loads base.graphql first, then every other SDL file. No side effects beyond reading files. */
export function loadTypeDefs(): string {
  const files = readdirSync(schemaDir)
    .filter((f) => f.endsWith('.graphql'))
    .sort((a, b) => (a === 'base.graphql' ? -1 : b === 'base.graphql' ? 1 : a.localeCompare(b)));
  return files.map((f) => readFileSync(join(schemaDir, f), 'utf8')).join('\n');
}

export function buildSchema(): GraphQLSchema {
  return makeExecutableSchema({ typeDefs: loadTypeDefs(), resolvers });
}

/** Builds the Apollo server without opening a port; tests call executeOperation on it. */
export function buildServer(config: Config, extraPlugins: ApolloServerPlugin<GraphQLContext>[] = []) {
  const dev = !config.isProduction;
  return new ApolloServer<GraphQLContext>({
    schema: buildSchema(),
    introspection: dev,
    csrfPrevention: true,
    allowBatchedHttpRequests: false,
    includeStacktraceInErrorResponses: false,
    formatError: (formatted) => formatError(formatted, config.isProduction),
    plugins: [
      dev ? ApolloServerPluginLandingPageLocalDefault({ embed: false }) : ApolloServerPluginLandingPageDisabled(),
      ...extraPlugins,
    ],
  });
}
