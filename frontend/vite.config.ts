import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The browser only ever calls the relative /graphql; the dev server forwards it (WebSocket included) to the BFF.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const bffPort = process.env.BFF_PORT ?? env.BFF_PORT ?? '4000';
  const target = `http://localhost:${bffPort}`;
  return {
    plugins: [react()],
    css: { preprocessorOptions: { scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin'] } } },
    server: { proxy: { "/api": "http://localhost:8080", "/graphql": { target, ws: true, changeOrigin: false } } },
    preview: { proxy: { "/api": "http://localhost:8080", "/graphql": { target, ws: true, changeOrigin: false } } },
  };
});
