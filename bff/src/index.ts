import { createServer } from 'node:http';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import pino from 'pino';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';

let config;
try {
  config = loadConfig();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
const log = pino({ level: config.logLevel, redact: ['req.headers.authorization'] });

const http = createServer();
const { express, apollo } = await buildApp(config, { plugins: [ApolloServerPluginDrainHttpServer({ httpServer: http })] });
http.on('request', express);

await new Promise<void>((resolve) => http.listen({ port: config.port }, resolve));
log.info({ port: config.port, backendUrl: config.backendUrl, env: config.nodeEnv }, 'BFF listening on /graphql');

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  log.info({ signal }, 'shutting down');
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  try {
    await apollo.stop(); // drains the HTTP server via the plugin
    process.exit(0);
  } catch (error) {
    log.error({ err: error }, 'shutdown failed');
    process.exit(1);
  }
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
