# react-login

Demo app exercising the **client-side (public client, PKCE-only)** usage
pattern of the [`request-oauth2`](../request_oauth2) library. Vite + React +
TypeScript, no backend of its own — the browser talks directly to the mock
identity provider and the decode service.

## Prerequisites

The [`request-oauth2`](../request_oauth2) library is installed as a `file:`
dependency and is consumed via its built `dist/` output, so build it first:

```sh
cd ../request_oauth2
npm install
npm run build
```

This app also needs two other local services running:

1. **mock-oidc-provider** (issues authorization codes and tokens) — from
   `../mock-oidc-provider`:
   ```sh
   npm run dev
   ```
   Listens on http://localhost:4000.

2. **decode-service** (verifies and decodes the `id_token`) — from
   `../decode-service`:
   ```sh
   source .venv/bin/activate
   uvicorn main:app --reload --port 8000
   ```
   Listens on http://localhost:8000.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:5173, click **Login**, complete the mock login, and
you should land back on `/` with your decoded claims shown.

## Config

See `.env.example` for the required environment variables (already copied
to `.env` with matching local-dev defaults — no edits needed for local
development).
