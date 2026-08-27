import { useState } from 'react';
import { buildAuthorizationUrl, fetchOidcConfiguration, generatePkcePair } from 'request-oauth2';
import { oidcConfig } from '../oidcClient';
import { storeAuthRequest } from '../storage';

export function Home() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError(null);
    setLoading(true);
    try {
      const discovery = await fetchOidcConfiguration(oidcConfig.wellKnownUrl);
      const pkce = await generatePkcePair();
      const { url, state } = buildAuthorizationUrl({
        authorizationEndpoint: discovery.authorization_endpoint,
        clientId: oidcConfig.clientId,
        redirectUri: oidcConfig.redirectUri,
        scope: oidcConfig.scope,
        codeChallenge: pkce.codeChallenge,
      });
      storeAuthRequest({ state, codeVerifier: pkce.codeVerifier });
      window.location.href = url;
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : 'Unknown error starting login');
    }
  }

  return (
    <main>
      <h1>react-login demo</h1>
      {error && <p role="alert">{error}</p>}
      <button onClick={handleLogin} disabled={loading}>
        {loading ? 'Redirecting…' : 'Login'}
      </button>
    </main>
  );
}
