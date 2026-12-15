/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GRAPHQL_URL?: string;
  readonly VITE_SEED_HINT_EMAIL?: string;
  readonly VITE_SEED_HINT_PASSWORD?: string;
  readonly VITE_SANDBOX_CONTROLS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
