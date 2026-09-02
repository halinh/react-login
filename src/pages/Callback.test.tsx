import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('request-oauth2', () => {
  class OAuth2Error extends Error {}
  class TokenExchangeError extends OAuth2Error {}
  class ProxyTokenExchangeError extends OAuth2Error {}
  class DecodeError extends OAuth2Error {}
  class DiscoveryError extends OAuth2Error {}
  class ConfidentialClientInBrowserError extends OAuth2Error {}
  return {
    OAuth2Error,
    TokenExchangeError,
    ProxyTokenExchangeError,
    DecodeError,
    DiscoveryError,
    ConfidentialClientInBrowserError,
    fetchOidcConfiguration: vi.fn().mockResolvedValue({
      authorization_endpoint: 'http://localhost:4000/authorize',
      token_endpoint: 'http://localhost:4000/token',
    }),
    exchangeCodeForToken: vi.fn(),
    exchangeCodeForTokenViaBackend: vi.fn(),
    decodeIdToken: vi.fn().mockResolvedValue({ sub: 'from-decode-endpoint' }),
    createSession: vi.fn((tr: { access_token: string; id_token?: string }, claims: unknown) => ({
      accessToken: tr.access_token,
      idToken: tr.id_token,
      claims,
      expiresAt: null,
    })),
  };
});

import {
  decodeIdToken,
  exchangeCodeForToken,
  exchangeCodeForTokenViaBackend,
  fetchOidcConfiguration,
  ProxyTokenExchangeError,
} from 'request-oauth2';
import { Callback } from './Callback';

function primeCallback(flow: 'public' | 'confidential', state = 'state-1') {
  sessionStorage.setItem(
    'react-login.authRequest',
    JSON.stringify({ state, codeVerifier: 'ver-1', flow }),
  );
  window.history.pushState({}, '', `/callback?code=auth-code-123&state=${state}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(decodeIdToken).mockResolvedValue({ sub: 'from-decode-endpoint' });
});

describe('Callback', () => {
  it('confidential flow: exchanges via exchangeCodeForTokenViaBackend and reads claims from the response, no decodeIdToken', async () => {
    primeCallback('confidential');
    vi.mocked(exchangeCodeForTokenViaBackend).mockResolvedValue({
      access_token: 'at-1',
      id_token: 'idt-1',
      claims: { sub: 'from-proxy' },
    } as never);

    render(<Callback />);

    await waitFor(() => expect(screen.getByText(/Login successful/)).toBeInTheDocument());

    expect(fetchOidcConfiguration).not.toHaveBeenCalled();
    expect(exchangeCodeForToken).not.toHaveBeenCalled();
    expect(vi.mocked(exchangeCodeForTokenViaBackend).mock.calls[0][0]).toEqual({
      tokenProxyEndpoint: 'http://localhost:8000/token',
      code: 'auth-code-123',
      codeVerifier: 'ver-1',
      redirectUri: 'http://localhost:5173/callback',
    });
    expect(decodeIdToken).not.toHaveBeenCalled();

    const stored = JSON.parse(sessionStorage.getItem('react-login.session') as string);
    expect(stored.claims).toEqual({ sub: 'from-proxy' });
  });

  it('public flow: exchanges against the discovered token endpoint and decodes via decodeIdToken', async () => {
    primeCallback('public');
    vi.mocked(exchangeCodeForToken).mockResolvedValue({
      access_token: 'at-1',
      id_token: 'idt-1',
    } as never);

    render(<Callback />);

    await waitFor(() => expect(screen.getByText(/Login successful/)).toBeInTheDocument());

    expect(fetchOidcConfiguration).toHaveBeenCalled();
    expect(vi.mocked(exchangeCodeForToken).mock.calls[0][0]).toMatchObject({
      tokenEndpoint: 'http://localhost:4000/token',
      clientId: 'react-login-public',
    });
    expect(decodeIdToken).toHaveBeenCalledWith({
      decodeEndpoint: 'http://localhost:8000/decode',
      idToken: 'idt-1',
    });
  });

  it('rejects a state mismatch without any network call', async () => {
    primeCallback('confidential', 'stored-state');
    window.history.pushState({}, '', '/callback?code=auth-code-123&state=different-state');

    render(<Callback />);

    await waitFor(() => expect(screen.getByText('Login failed')).toBeInTheDocument());
    expect(screen.getByRole('alert').textContent).toMatch(/State mismatch/);
    expect(exchangeCodeForToken).not.toHaveBeenCalled();
  });

  it('shows "Token exchange failed" when the proxy exchange rejects with ProxyTokenExchangeError', async () => {
    primeCallback('confidential');
    vi.mocked(exchangeCodeForTokenViaBackend).mockRejectedValue(
      new ProxyTokenExchangeError('bad grant'),
    );

    render(<Callback />);

    await waitFor(() => expect(screen.getByText('Login failed')).toBeInTheDocument());
    expect(screen.getByRole('alert').textContent).toMatch(/Token exchange failed: bad grant/);
  });
});
