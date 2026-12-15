import { describe, expect, it } from 'vitest';
import { buildDigitalReference, buildDocumentReference, buildRunReference, sandboxControlsEnabled } from '../lib/identity-sandbox';

const ID = '3f2b8c1e-0000-4000-8000-000000000001';

describe('identity sandbox controls', () => {
  it('is on in dev or when VITE_SANDBOX_CONTROLS is true, and off otherwise', () => {
    expect(sandboxControlsEnabled({ DEV: true })).toBe(true);
    expect(sandboxControlsEnabled({ DEV: false, VITE_SANDBOX_CONTROLS: 'true' })).toBe(true);
    expect(sandboxControlsEnabled({ DEV: false })).toBe(false);
    expect(sandboxControlsEnabled({ DEV: false, VITE_SANDBOX_CONTROLS: 'false' })).toBe(false);
  });

  it('builds an opaque r2r-<uuid> reference by default', () => {
    expect(buildDigitalReference('', true, ID)).toBe(`r2r-${ID}`);
    expect(buildDigitalReference('?identity=other', true, ID)).toBe(`r2r-${ID}`);
  });

  it('prefixes fail- and pending- only when sandbox controls are on', () => {
    expect(buildDigitalReference('?identity=fail', true, ID)).toBe(`fail-r2r-${ID}`);
    expect(buildDigitalReference('?identity=pending', true, ID)).toBe(`pending-r2r-${ID}`);
    expect(buildDigitalReference('?identity=fail', false, ID)).toBe(`r2r-${ID}`);
    expect(buildDigitalReference('?identity=pending', false, ID)).toBe(`r2r-${ID}`);
  });

  it('generates unique references with the expected prefixes', () => {
    expect(buildRunReference()).toMatch(/^r2r-.{8,}/);
    expect(buildDocumentReference()).toMatch(/^doc-.{8,}/);
    expect(buildDocumentReference()).not.toBe(buildDocumentReference());
  });
});
