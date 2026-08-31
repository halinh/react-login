import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // oidcClient.ts reads these at module load and throws if any is missing.
    env: {
      VITE_OIDC_WELL_KNOWN_URL: 'http://localhost:4000/.well-known/openid-configuration',
      VITE_OIDC_CLIENT_ID: 'react-login-public',
      VITE_OIDC_REDIRECT_URI: 'http://localhost:5173/callback',
      VITE_OIDC_SCOPE: 'openid profile email',
      VITE_DECODE_ENDPOINT: 'http://localhost:8000/decode',
      VITE_OIDC_CONFIDENTIAL_CLIENT_ID: 'react-login-confidential',
      VITE_OIDC_CONFIDENTIAL_TOKEN_ENDPOINT: 'http://localhost:8000/token',
    },
  },
});
