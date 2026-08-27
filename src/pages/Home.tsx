import { useState } from 'react';
import { buildAuthorizationUrl, fetchOidcConfiguration, generatePkcePair, isAuthenticated } from 'request-oauth2';
import type { Session } from 'request-oauth2';
import { oidcConfig } from '../oidcClient';
import { clearSession, loadSession, storeAuthRequest } from '../storage';

export function Home() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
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

  function handleLogout() {
    clearSession();
    setSession(null);
  }

  if (session && isAuthenticated(session)) {
    return (
      <main>
        <h1>react-login demo</h1>
        <p>Logged in.</p>
        <pre>{JSON.stringify(session.claims, null, 2)}</pre>
        <button onClick={handleLogout}>Logout</button>
      </main>
    );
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
