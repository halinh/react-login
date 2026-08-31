import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('request-oauth2', () => ({
  fetchOidcConfiguration: vi.fn().mockResolvedValue({
    authorization_endpoint: 'http://localhost:4000/authorize',
    token_endpoint: 'http://localhost:4000/token',
  }),
  generatePkcePair: vi
    .fn()
    .mockResolvedValue({ codeVerifier: 'ver-1', codeChallenge: 'chal-1', codeChallengeMethod: 'S256' }),
  buildAuthorizationUrl: vi.fn(({ clientId }: { clientId: string }) => ({
    url: `http://localhost:4000/authorize?client_id=${clientId}`,
    state: 'state-1',
  })),
  isAuthenticated: vi.fn(() => false),
}));

import { buildAuthorizationUrl, isAuthenticated } from 'request-oauth2';
import { Home } from './Home';
import { loadAuthRequest } from '../storage';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isAuthenticated).mockReturnValue(false);
  window.history.pushState({}, '', '/');
});

describe('Home', () => {
  it('renders both login buttons when logged out', () => {
    render(<Home />);
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Login as confidential client (via backend)' }),
    ).toBeInTheDocument();
  });

  it('starts the public flow with the public client id and flow "public"', async () => {
    render(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => expect(buildAuthorizationUrl).toHaveBeenCalled());
    expect(vi.mocked(buildAuthorizationUrl).mock.calls[0][0]).toMatchObject({
      clientId: 'react-login-public',
    });
    expect(loadAuthRequest()).toMatchObject({ flow: 'public', codeVerifier: 'ver-1' });
  });

  it('starts the confidential flow with the confidential client id and flow "confidential"', async () => {
    render(<Home />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Login as confidential client (via backend)' }),
    );

    await waitFor(() => expect(buildAuthorizationUrl).toHaveBeenCalled());
    expect(vi.mocked(buildAuthorizationUrl).mock.calls[0][0]).toMatchObject({
      clientId: 'react-login-confidential',
    });
    expect(loadAuthRequest()).toMatchObject({ flow: 'confidential' });
  });

  it('shows the decoded claims and a Logout button when a valid session exists', () => {
    sessionStorage.setItem(
      'react-login.session',
      JSON.stringify({ accessToken: 'at-1', claims: { sub: 'demo-user-1' }, expiresAt: null }),
    );
    vi.mocked(isAuthenticated).mockReturnValue(true);

    render(<Home />);

    expect(screen.getByText(/Logged in\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    expect(screen.getByText(/"sub": "demo-user-1"/)).toBeInTheDocument();
  });
});
