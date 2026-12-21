# BriefReady email analysis

This folder contains the Firebase Functions backend. Email parsing runs through the Functions API. When `HF_TOKEN` is available, the API calls Hugging Face Inference Providers with `Qwen/Qwen3-4B-Instruct-2507`, validates the JSON result, and generates missing-detail questions. If the token, provider, or model output is unavailable or invalid, a deterministic parser in `src/emailAnalysis.ts` is used. The React app never receives the Hugging Face token.

## Local setup

From the repository root, install frontend and Functions dependencies in their own folders:

```bash
cd BriefReady-Frontend
cp .env.example .env
npm ci
cd ../functions
cp .env.example .env
npm ci
```

The Firebase browser config in `BriefReady-Frontend/.env` is public application config. Do not put server credentials in that file.

Create `functions/.secret.local` (ignored by Git) for local provider secrets:

```dotenv
HF_TOKEN=hf_your_inference_token
RESEND_API_KEY=re_your_resend_key
```

Use a Hugging Face fine-grained token with **Inference Providers** permission. Add a sender verified with Resend and a client URL to `functions/.env`:

```dotenv
BRIEFREADY_FROM_EMAIL="BriefReady <briefs@your-verified-domain.example>"
CLIENT_APP_URL=http://localhost:5173
```

Start the emulators at the repository root:

```bash
npx firebase-tools emulators:start --project brief-ready-b480f --only functions,firestore
```

In a separate terminal, run the frontend with `cd BriefReady-Frontend && npm run dev` and open `http://localhost:5173/email`.

Without `HF_TOKEN`, the fallback parser still returns project data and questions, but live Qwen inference is not active. Without Resend credentials and a verified sender, no client email is sent; the saved room can still be shared manually by room ID and access key.

## Production secrets

Each deployer must create their own secrets in Firebase. Enter the values only when the CLI prompts; do not paste them into shell commands, source files, or frontend environment variables:

```bash
firebase functions:secrets:set HF_TOKEN --project brief-ready-b480f
firebase functions:secrets:set RESEND_API_KEY --project brief-ready-b480f
firebase deploy --only functions:api --project brief-ready-b480f
```

Configure `BRIEFREADY_FROM_EMAIL` and `CLIENT_APP_URL` for the deployed Functions runtime. `CLIENT_APP_URL` must be the public frontend origin, not localhost. Verify the sender domain with Resend before expecting invitations to deliver.

## Current behavior and limitations

- `POST /api/parseEmail` returns a normalized analysis with `parserSource` set to `huggingface` or `fallback`.
- The review and client room use the same parsed questions. Authenticated room records are stored in Firestore, with access keys stored as hashes.
- Client answers update the matching brief fields, remove answered questions, and create a freelancer notification. The dashboard can retrieve those changes across devices. Freelancer-only room/brief writes check the account role on the server.
- Resend invitations are attempted only after a signed-in freelancer saves a room and the analysis includes questions and a client email address found in the original email. The API response includes `clientNotified` so the UI can distinguish email delivery from manual sharing.
- Client answers and change requests are written to the room in Firestore after the client submits a valid room access key. The freelancer dashboard refreshes remote room activity every 15 seconds. Email alerts are optional and require Resend configuration.

## Implementation map

- `src/index.ts` — API, Hugging Face call, room storage/access, optional Resend invite.
- `src/emailAnalysis.ts` — analysis types, fallback parser, question mapping, and model result normalization.
- `src/emailAnalysis.test.ts` — email parsing and missing-detail tests.
- `src/security.ts` — access-key hashing and security helpers.
