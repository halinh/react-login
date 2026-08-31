import { useState } from 'react';
import { buildAuthorizationUrl, fetchOidcConfiguration, generatePkcePair, isAuthenticated } from 'request-oauth2';
import type { Session } from 'request-oauth2';
import { oidcConfig } from '../oidcClient';
import { clearSession, loadSession, storeAuthRequest, type LoginFlow } from '../storage';

export function Home() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<LoginFlow | null>(null);

  async function handleLogin(flow: LoginFlow) {
    setError(null);
    setLoading(flow);
    try {
      const discovery = await fetchOidcConfiguration(oidcConfig.wellKnownUrl);
      const pkce = await generatePkcePair();
      const { url, state } = buildAuthorizationUrl({
        authorizationEndpoint: discovery.authorization_endpoint,
        clientId: flow === 'confidential' ? oidcConfig.confidentialClientId : oidcConfig.clientId,
        redirectUri: oidcConfig.redirectUri,
        scope: oidcConfig.scope,
        codeChallenge: pkce.codeChallenge,
      });
      storeAuthRequest({ state, codeVerifier: pkce.codeVerifier, flow });
      window.location.href = url;
    } catch (err) {
      setLoading(null);
      setError(err instanceof Error ? err.message : 'Unknown error starting login');
    }
  }

  async function handleLogout() {
    clearSession();
    setSession(null);
    // RP-initiated logout: bounce through the IdP's end_session_endpoint so the
    // mock's SSO session cookie is cleared too, then it redirects back here.
    try {
      const discovery = await fetchOidcConfiguration(oidcConfig.wellKnownUrl);
      const endSessionEndpoint = discovery.end_session_endpoint;
      if (typeof endSessionEndpoint === 'string') {
        const url = new URL(endSessionEndpoint);
        url.searchParams.set('client_id', oidcConfig.clientId);
        url.searchParams.set(
          'post_logout_redirect_uri',
          new URL('/', window.location.origin).toString(),
        );
        window.location.href = url.toString();
      }
    } catch {
      // Discovery failed — local logout already happened, stay on the page.
    }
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
      <button onClick={() => handleLogin('public')} disabled={loading !== null}>
        {loading === 'public' ? 'Redirecting…' : 'Login'}
      </button>
      <button onClick={() => handleLogin('confidential')} disabled={loading !== null}>
        {loading === 'confidential'
          ? 'Redirecting…'
          : 'Login as confidential client (via backend)'}
      </button>
    </main>
  );
}
