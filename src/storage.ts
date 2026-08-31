// sessionStorage-backed persistence for the in-flight authorization request
// (state + codeVerifier, needed across the redirect round-trip to the IdP)
// and for the resulting Session (so a page refresh doesn't lose login state).

import type { Session } from 'request-oauth2';

const AUTH_REQUEST_KEY = 'react-login.authRequest';
const SESSION_KEY = 'react-login.session';

export type LoginFlow = 'public' | 'confidential';

export interface AuthRequest {
  state: string;
  codeVerifier: string;
  // Which login button started this request — decides how /callback exchanges
  // the code (browser-side against the IdP, or via the decode-service proxy).
  flow: LoginFlow;
}

export function storeAuthRequest(request: AuthRequest): void {
  sessionStorage.setItem(AUTH_REQUEST_KEY, JSON.stringify(request));
}

export function loadAuthRequest(): AuthRequest | null {
  const raw = sessionStorage.getItem(AUTH_REQUEST_KEY);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as AuthRequest;
}

export function clearAuthRequest(): void {
  sessionStorage.removeItem(AUTH_REQUEST_KEY);
}

export function storeSession(session: Session): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function loadSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as Session;
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}
