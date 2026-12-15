import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  // graphql 16 ships CJS and ESM builds; force one so graphql-scalars and Apollo share a single instance.
  resolve: { alias: [{ find: /^graphql$/, replacement: 'graphql/index.js' }] },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    reporters: ['default', 'junit'],
    outputFile: { junit: 'vitest.xml' },
  },
});
