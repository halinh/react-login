/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OIDC_WELL_KNOWN_URL: string;
  readonly VITE_OIDC_CLIENT_ID: string;
  readonly VITE_OIDC_REDIRECT_URI: string;
  readonly VITE_OIDC_SCOPE: string;
  readonly VITE_DECODE_ENDPOINT: string;
  readonly VITE_OIDC_CONFIDENTIAL_CLIENT_ID: string;
  readonly VITE_OIDC_CONFIDENTIAL_TOKEN_ENDPOINT: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
