import { describe, expect, it } from 'vitest';
import { clearAuthRequest, loadAuthRequest, storeAuthRequest } from './storage';

describe('AuthRequest storage', () => {
  it('round-trips state, codeVerifier and flow', () => {
    storeAuthRequest({ state: 's-1', codeVerifier: 'v-1', flow: 'confidential' });
    expect(loadAuthRequest()).toEqual({ state: 's-1', codeVerifier: 'v-1', flow: 'confidential' });
  });

  it('returns null once cleared', () => {
    storeAuthRequest({ state: 's-1', codeVerifier: 'v-1', flow: 'public' });
    clearAuthRequest();
    expect(loadAuthRequest()).toBeNull();
  });
});
