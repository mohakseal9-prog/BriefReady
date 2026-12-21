# BriefReady

BriefReady turns a client email into a structured project brief and follow-up questions. The frontend is in `BriefReady-Frontend/`; Firebase Functions and Firestore rules are at the repository root and in `functions/`.

## Clone and install

```bash
git clone https://github.com/mohakseal9-prog/BriefReady.git
cd BriefReady/BriefReady-Frontend
cp .env.example .env
npm ci
```

The Firebase browser configuration is prefilled for the BriefReady Firebase project. Firebase web API keys are public client configuration; restrict the key in Google Cloud and protect data with Firebase Authentication and Firestore rules. If you are using your own Firebase project, replace the full configuration in `BriefReady-Frontend/.env` with that project's web app values.

Install the Functions dependencies in a second terminal:

```bash
cd BriefReady/functions
cp .env.example .env
npm ci
```

For local Qwen inference, create `functions/.secret.local` and set your own Hugging Face token:

```dotenv
HF_TOKEN=hf_your_inference_token
```

The token must have Hugging Face **Inference Providers** permission. `functions/.secret.local` is ignored by Git. Never put the token in the frontend `.env`, a `VITE_*` variable, or a committed file. Without a valid token, BriefReady uses its built-in fallback parser; the Qwen connection will not be active.

To use automatic client email invitations, add a Resend key to the same `functions/.secret.local` file and set a verified sender in `functions/.env`:

```dotenv
RESEND_API_KEY=re_your_resend_key
BRIEFREADY_FROM_EMAIL="BriefReady <briefs@your-verified-domain.example>"
CLIENT_APP_URL=http://localhost:5173
```

Email invitations are optional. If Resend is not configured, a signed-in freelancer can share the room ID and access key manually.

## Run locally

Start the Firebase emulators from the repository root:

```bash
npx firebase-tools emulators:start --project brief-ready-b480f --only functions,firestore
```

In another terminal, start the frontend:

```bash
cd BriefReady-Frontend
npm run dev
```

Open `http://localhost:5173/email`, paste a client email, or choose **Load sample email**, then click **Parse email**. The Vite development server proxies `/api` to the local Firebase Functions emulator.

Firebase Authentication email/password sign-in must be enabled in the Firebase console. For a different Firebase project, also update the project ID used by `firebase.json`, the frontend `.env`, and `functions/.env`.

## Pipeline overview

1. The frontend sends the email to `POST /api/parseEmail`.
2. The Functions API calls Hugging Face's OpenAI-compatible chat endpoint with `Qwen/Qwen3-4B-Instruct-2507` when `HF_TOKEN` is available.
3. The backend validates and normalizes the model JSON. If the token, provider, request, or model response fails validation, the deterministic backend parser handles the email. If the API is unreachable, a browser-side fallback keeps local parsing available.
4. The review screen shows extracted data, missing fields, and follow-up questions.
5. When the freelancer is signed in, the room is saved to Firestore. The client enters the room ID and access key at `/join` and sees the brief and questions.
6. Client accounts can open shared rooms and answer the follow-up questions, but cannot open freelancer brief creation, editing, dashboard, or segmentation routes. The API enforces the freelancer role for brief and room management too.
7. Client answers fill in the corresponding missing brief fields, remove answered questions, and save the updated brief and activity to Firestore. The freelancer dashboard refreshes those updates; if Resend is configured, the freelancer also receives an email.
8. If Resend is configured, the backend emails the client the questions and room access details. Otherwise, the freelancer shares the credentials manually.

For the exact API request, output format, setup details, and current limitations, see [`functions/README.md`](functions/README.md).

## Validate

```bash
cd functions
npm run build
npm test
cd ../BriefReady-Frontend
npm run build
```

No secrets are included in the repository. Each clone needs its own Hugging Face token to activate Qwen inference and its own Resend configuration for email delivery.
