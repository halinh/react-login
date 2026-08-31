import { useEffect, useState } from 'react';
import {
  ConfidentialClientInBrowserError,
  DecodeError,
  DiscoveryError,
  OAuth2Error,
  TokenExchangeError,
  createSession,
  decodeIdToken,
  exchangeCodeForToken,
  fetchOidcConfiguration,
} from 'request-oauth2';
import type { Claims, TokenResponse } from 'request-oauth2';
import { oidcConfig } from '../oidcClient';
import { clearAuthRequest, loadAuthRequest, storeSession } from '../storage';

type CallbackStatus = { kind: 'processing' } | { kind: 'error'; message: string } | { kind: 'done' };

// The decode-service proxy returns the OAuth2 token response with the decoded
// id_token claims tacked on. exchangeCodeForToken passes that extra key through.
type ProxyTokenResponse = TokenResponse & { claims: Claims };

export function Callback() {
  const [status, setStatus] = useState<CallbackStatus>({ kind: 'processing' });

  useEffect(() => {
    void handleCallback();

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const returnedState = params.get('state');
      const errorParam = params.get('error');

      if (errorParam) {
        setStatus({ kind: 'error', message: `Authorization server returned an error: ${errorParam}` });
        return;
      }

      if (!code || !returnedState) {
        setStatus({ kind: 'error', message: 'Missing code or state in callback URL.' });
        return;
      }

      const authRequest = loadAuthRequest();
      if (!authRequest) {
        setStatus({
          kind: 'error',
          message: 'No pending login request found (state was lost, e.g. after a page reload before login completed).',
        });
        return;
      }

      if (authRequest.state !== returnedState) {
        setStatus({
          kind: 'error',
          message: 'State mismatch: the returned state does not match the value stored before redirecting to the authorization server.',
        });
        return;
      }

      const confidential = authRequest.flow === 'confidential';

      try {
        // Confidential flow points the token exchange at decode-service's /token
        // proxy (which injects the client_secret); the public flow hits the IdP's
        // token endpoint from discovery directly. No clientSecret is ever passed
        // to the library here, so ConfidentialClientInBrowserError cannot fire —
        // it stays in the catch below purely as a guard-rail.
        let tokenEndpoint: string;
        let clientId: string;
        if (confidential) {
          tokenEndpoint = oidcConfig.confidentialTokenEndpoint;
          clientId = oidcConfig.confidentialClientId;
        } else {
          const discovery = await fetchOidcConfiguration(oidcConfig.wellKnownUrl);
          tokenEndpoint = discovery.token_endpoint;
          clientId = oidcConfig.clientId;
        }

        const tokenResponse = await exchangeCodeForToken({
          tokenEndpoint,
          clientId,
          redirectUri: oidcConfig.redirectUri,
          code,
          codeVerifier: authRequest.codeVerifier,
        });

        if (!tokenResponse.id_token) {
          setStatus({ kind: 'error', message: 'Token response did not include an id_token.' });
          return;
        }

        // Confidential: the proxy already decoded the id_token for us.
        // Public: decode it via decode-service's /decode endpoint.
        const claims = confidential
          ? (tokenResponse as ProxyTokenResponse).claims
          : await decodeIdToken({
              decodeEndpoint: oidcConfig.decodeEndpoint,
              idToken: tokenResponse.id_token,
            });

        const session = createSession(tokenResponse, claims);
        storeSession(session);
        clearAuthRequest();
        setStatus({ kind: 'done' });
        window.location.href = '/';
      } catch (err) {
        clearAuthRequest();
        if (err instanceof DiscoveryError) {
          setStatus({ kind: 'error', message: `Failed to load OIDC discovery document: ${err.message}` });
        } else if (err instanceof ConfidentialClientInBrowserError) {
          setStatus({ kind: 'error', message: `Client configuration error: ${err.message}` });
        } else if (err instanceof TokenExchangeError) {
          setStatus({ kind: 'error', message: `Token exchange failed: ${err.message}` });
        } else if (err instanceof DecodeError) {
          setStatus({ kind: 'error', message: `Failed to decode id_token: ${err.message}` });
        } else if (err instanceof OAuth2Error) {
          setStatus({ kind: 'error', message: err.message });
        } else {
          setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Unknown error during login callback.' });
        }
      }
    }
  }, []);

  if (status.kind === 'processing') {
    return (
      <main>
        <p>Completing login…</p>
      </main>
    );
  }

  if (status.kind === 'error') {
    return (
      <main>
        <h1>Login failed</h1>
        <p role="alert">{status.message}</p>
        <a href="/">Back to home</a>
      </main>
    );
  }

  return (
    <main>
      <p>Login successful, redirecting…</p>
    </main>
  );
}
