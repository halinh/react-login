// Centralized environment configuration for the OIDC clients.
// Vite exposes variables prefixed with VITE_ on import.meta.env at build time.
// This app never holds a clientSecret: the public flow is PKCE-only, and the
// confidential flow delegates the token exchange to decode-service, which holds
// the secret server-side.

export interface OidcEnvConfig {
  wellKnownUrl: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  decodeEndpoint: string;
  // Confidential "via backend" flow: a second client id + the decode-service
  // token-exchange proxy that exchangeCodeForToken targets instead of the IdP.
  confidentialClientId: string;
  confidentialTokenEndpoint: string;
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
  confidentialClientId: requireEnv(
    'VITE_OIDC_CONFIDENTIAL_CLIENT_ID',
    import.meta.env.VITE_OIDC_CONFIDENTIAL_CLIENT_ID,
  ),
  confidentialTokenEndpoint: requireEnv(
    'VITE_OIDC_CONFIDENTIAL_TOKEN_ENDPOINT',
    import.meta.env.VITE_OIDC_CONFIDENTIAL_TOKEN_ENDPOINT,
  ),
};
