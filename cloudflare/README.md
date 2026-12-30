# Đôla API – Cloudflare Workers

This Worker is the only server-side entry point planned for Gemini. It does not store financial records.

## Required Cloudflare configuration

The web app is built as a static Vite SPA into `dist/`; Cloudflare Workers Assets serves it on the same hostname as the API. The Android app will use the public Worker URL via `VITE_DOLA_API_URL` after deployment.

1. Authenticate Wrangler with your Cloudflare account (`npx wrangler login`).
2. From the repository root, deploy the static app and Worker together with `npm run deploy:cloudflare`.
3. The first deployment can run without a Gemini key; `/api/health` should report `geminiConfigured: false`.
3. Set Worker variables:
   - `FIREBASE_PROJECT_ID=q-bot-fx-c1d1e`
   - `GEMINI_MODEL` to a currently supported Gemini model
   - `ALLOWED_ORIGINS` to the exact production Pages origin(s), comma-separated
4. Add the secret only after the Worker has been deployed and health/auth checks pass:

   ```sh
   npx wrangler secret put GEMINI_API_KEY --config cloudflare/wrangler.toml
   ```

   Paste the key only into the interactive secret prompt. Never commit it or put it in a `VITE_*` variable.

## Endpoints

- `GET /api/health`: public deployment health; reports only whether a secret is configured.
- `POST /api/dola/chat`: requires a Firebase ID token in `Authorization: Bearer …`. Verifies RS256 signature, issuer and audience against Firebase Secure Token public keys.

Conversation history is sent only as the latest 10 chat messages and is held in the app UI state; the Worker does not persist chat history. Personal notes attached to transactions are intentionally excluded from the model context.\n\nRequest body:

```json
{
  "message": "Hãy lập kế hoạch tích lũy cho mục tiêu của tôi",
  "financialSnapshot": {
    "currency": "VND",
    "asOf": "YYYY-MM-DD",
    "assets": [],
    "goals": []
  }
}
```

The financial snapshot is supplied by the authenticated app at request time. This Worker does not save it, log it, or accept client-supplied user IDs. The user ID comes only from the verified Firebase token.

## Cloudflare edge protection

Before adding the Gemini secret, create a Cloudflare Rate Limiting rule for `POST /api/dola/chat` (start with a conservative limit such as 15 requests per minute per IP, then tune after observing legitimate usage). Do not enable detailed request-body logging; financial snapshots must not appear in logs. The Worker itself never logs request bodies or Firebase tokens.

## Safety boundary

- This first version is read-only. It cannot create/edit/delete financial transactions.
- Gemini output is advisory text only; it is not executable app commands.
- No database binding is configured.
- The client must continue working when the Worker or Gemini is unavailable.
- CORS allow-list must contain exact trusted app origins; do not use `*`.
- Before enabling real use, add Cloudflare rate limiting, request monitoring without financial payloads, and verify Firebase authorized domains / token issuance for the deployed app.

## Local validation

```sh
npm run test:cloudflare
```

Do not add `GEMINI_API_KEY` to Wrangler vars or this repository.
