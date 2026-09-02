# react-login

Demo app exercising two client-side usage patterns of the
[`request-oauth2`](https://www.npmjs.com/package/request-oauth2) library. Vite +
React + TypeScript, no backend of its own — the browser talks to the mock
identity provider and the decode service directly.

## Flows

The home page has two login buttons; both do PKCE + the redirect in the browser
and differ only in how the authorization `code` is exchanged:

| Button | Client | Token exchange | id_token decode |
| --- | --- | --- | --- |
| **Login** | `react-login-public` (public) | `exchangeCodeForToken` in the browser, straight to `mock-oidc-provider`'s `/token` | separate `decodeIdToken` → `decode-service` `POST /decode` |
| **Login as confidential client (via backend)** | `react-login-confidential` (confidential) | `exchangeCodeForTokenViaBackend` in the browser — POSTs `{ code, code_verifier, redirect_uri }` to `decode-service` `POST /token`, a proxy that injects the `client_secret` server-side | none — that proxy returns the decoded `claims` alongside the tokens |

The confidential button never puts a `client_secret` in the browser: the secret
lives only in `decode-service`. `mock-oidc-provider` enforces PKCE for both
clients (the confidential one also needs the secret).

## Prerequisites

The `request-oauth2` library is consumed from the local checkout
(`"request-oauth2": "file:../request_oauth2"`), so build it there first
(`cd ../request_oauth2 && npm install && npm run build`) before `npm install`
here.

This app also needs two other local services running:

1. **mock-oidc-provider** (issues authorization codes and tokens) — from
   `../mock-oidc-provider`:
   ```sh
   npm run dev
   ```
   Listens on http://localhost:4000.

2. **decode-service** (decodes the `id_token`; also the confidential
   token-exchange proxy) — from `../decode-service`:
   ```sh
   source .venv/bin/activate
   uvicorn main:app --reload --port 8000
   ```
   Listens on http://localhost:8000. The confidential flow needs its
   `OIDC_TOKEN_URL` and `OIDC_TOKEN_CLIENTS` env vars set (see its
   `.env.example`) — `OIDC_TOKEN_CLIENTS` maps this app's `redirect_uri` to the
   `react-login-confidential` client + secret.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:5173, click either login button, complete the mock login,
and you should land back on `/` with your decoded claims shown.

## Test

```sh
npm test          # vitest + @testing-library/react (happy-dom)
```

## Config

See `.env.example` for the required environment variables (already copied to
`.env` with matching local-dev defaults — no edits needed for local development).
The two `VITE_OIDC_CONFIDENTIAL_*` vars drive the confidential button.
