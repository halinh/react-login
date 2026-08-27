// Centralized environment configuration for the OIDC public client.
// Vite exposes variables prefixed with VITE_ on import.meta.env at build time.
// This app is a public client (PKCE-only): no clientSecret is ever read or stored here.

export interface OidcEnvConfig {
  wellKnownUrl: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  decodeEndpoint: string;
}

function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const oidcConfig: OidcEnvConfig = {
  wellKnownUrl: requireEnv('VITE_OIDC_WELL_KNOWN_URL', import.meta.env.VITE_OIDC_WELL_KNOWN_URL),
  clientId: requireEnv('VITE_OIDC_CLIENT_ID', import.meta.env.VITE_OIDC_CLIENT_ID),
  redirectUri: requireEnv('VITE_OIDC_REDIRECT_URI', import.meta.env.VITE_OIDC_REDIRECT_URI),
  scope: requireEnv('VITE_OIDC_SCOPE', import.meta.env.VITE_OIDC_SCOPE),
  decodeEndpoint: requireEnv('VITE_DECODE_ENDPOINT', import.meta.env.VITE_DECODE_ENDPOINT),
};
