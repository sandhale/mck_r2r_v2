import { Router } from 'express';
import type { Config } from './config.js';

/** /health is liveness (unconditional); /health/ready proxies the backend's readiness probe. */
export function healthRouter(config: Config, fetchImpl: typeof fetch = fetch): Router {
  const router = Router();
  router.get('/health', (_req, res) => {
    res.json({ status: 'UP' });
  });
  router.get('/health/ready', async (_req, res) => {
    try {
      const upstream = await fetchImpl(`${config.backendUrl}/actuator/health/readiness`, {
        signal: AbortSignal.timeout(config.readinessTimeoutMs),
      });
      if (upstream.ok) {
        res.json({ status: 'UP' });
        return;
      }
    } catch {
      // fall through: backend unreachable or timed out
    }
    res.status(503).json({ status: 'DOWN' });
  });
  return router;
}
