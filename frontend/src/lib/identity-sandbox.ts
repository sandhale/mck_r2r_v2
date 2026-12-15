import { newCorrelationId } from './correlation';

/** Sandbox controls are on in dev builds or when VITE_SANDBOX_CONTROLS=true; never in a production build otherwise. */
export function sandboxControlsEnabled(
  env: { DEV?: boolean; VITE_SANDBOX_CONTROLS?: string } = import.meta.env,
): boolean {
  return env.DEV === true || env.VITE_SANDBOX_CONTROLS === 'true';
}

/**
 * An opaque reference for the identity provider: `r2r-<uuid>`. With sandbox controls on, `?identity=fail|pending`
 * prefixes `fail-` / `pending-` so demos and e2e runs can drive the fallback.
 */
export function buildDigitalReference(search: string, sandbox: boolean, id: string = newCorrelationId()): string {
  const base = `r2r-${id}`;
  if (!sandbox) return base;
  const mode = new URLSearchParams(search).get('identity');
  if (mode === 'fail') return `fail-${base}`;
  if (mode === 'pending') return `pending-${base}`;
  return base;
}

/** Reference for the screening run: `r2r-<uuid>`. */
export function buildRunReference(id: string = newCorrelationId()): string {
  return `r2r-${id}`;
}

/** Protected reference for a chosen document photo: `doc-<uuid>`. No file content is ever read or sent. */
export function buildDocumentReference(id: string = newCorrelationId()): string {
  return `doc-${id}`;
}
