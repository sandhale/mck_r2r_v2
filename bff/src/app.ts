import { expressMiddleware } from '@as-integrations/express5';
import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import type { Config } from './config.js';
import { buildContext } from './context.js';
import { buildServer } from './server.js';
import { healthRouter } from './health.js';
import type { ApolloServer } from '@apollo/server';
import type { GraphQLContext } from './context.js';
import type { ApolloServerPlugin } from '@apollo/server';

export interface App {
  express: Express;
  apollo: ApolloServer<GraphQLContext>;
}

/** Starts Apollo and mounts /health, /health/ready and /graphql. The caller listens; apollo.stop() drains. */
export async function buildApp(
  config: Config,
  options: { plugins?: ApolloServerPlugin<GraphQLContext>[]; fetch?: typeof fetch } = {},
): Promise<App> {
  const apollo = buildServer(config, options.plugins ?? []);
  await apollo.start();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);
  app.use(healthRouter(config, options.fetch));
  app.use(
    '/graphql',
    // Explicit allow-list only; empty list = no CORS headers (same-origin through the proxy).
    cors({ origin: config.corsOrigins.length > 0 ? [...config.corsOrigins] : false }),
    express.json({ limit: config.bodyLimit }),
    expressMiddleware(apollo, {
      context: async ({ req }) =>
        buildContext(config, { headers: req.headers, remoteAddress: req.socket.remoteAddress }, options.fetch),
    }),
  );
  return { express: app, apollo };
}
