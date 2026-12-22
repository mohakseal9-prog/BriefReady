# BriefReady

BriefReady turns a client email into a project brief, lets the freelancer ask for missing details, and gives the client a project dashboard for questions and messages.

## Project layout

- `BriefReady-Frontend/`: React, TypeScript, and Vite app. Vercel hosts this static frontend.
- `functions/`: Firebase Functions API and email parsers. Deploy this backend to Firebase Functions; Vercel does not deploy this folder with the frontend project root.
- `firestore.rules`: Firestore rules for owner-only freelancer room reads. The Functions API uses Firebase Admin for server-side room updates.

## Local setup

Use Node.js 24 for frontend builds and Functions development and deployment. The frontend and Functions package files pin this supported runtime so Vercel does not select a newer default unexpectedly.

Install dependencies in both project folders:

```bash
cd functions && npm ci
cd ../BriefReady-Frontend && npm ci
```

Copy `BriefReady-Frontend/.env.example` to `BriefReady-Frontend/.env` and fill in the Firebase web app settings from Firebase Console → Project settings → Your apps. These `VITE_` values are public browser configuration; never put private service-account credentials or AI provider keys in the frontend environment.

Copy `functions/.env.example` to `functions/.env`. For local AI calls, set `GOOGLE_AI_STUDIO_API_KEY` there, or use Firebase's local secret file `functions/.secret.local`. The parser automatically uses its deterministic fallback when the AI key is missing, the quota returns 429, the provider is unavailable, or the model response is invalid.

The default local setup uses Firebase emulator ports in `firebase.json`:

```bash
# From the repository root
npx firebase-tools emulators:start --project brief-ready-b480f --only auth,firestore,functions

# From BriefReady-Frontend, in another terminal
npm run dev -- --host 0.0.0.0
```

Open `http://localhost:5173`. Vite proxies `/api` to the Functions emulator. If you use `firebase.local-test.json` instead, its Functions emulator is on port 5101; start Vite with `VITE_FUNCTIONS_EMULATOR_PORT=5101 npm run dev -- --host 0.0.0.0` so both ports match.

## Vercel deployment

The Vercel project should use `BriefReady-Frontend` as its Root Directory. Vercel detects Vite, runs `npm run build`, and publishes `dist/`. `BriefReady-Frontend/vercel.json` serves the SPA entry page on nested routes such as `/client/dashboard` and `/brief/editor/BR-0001`.

The frontend needs these Vercel environment variables in **Production** (and in **Preview** if preview deployments should work):

```dotenv
VITE_FIREBASE_API_KEY=<Firebase web app API key>
VITE_FIREBASE_AUTH_DOMAIN=<Firebase auth domain>
VITE_FIREBASE_PROJECT_ID=<Firebase project ID>
VITE_FIREBASE_STORAGE_BUCKET=<Firebase storage bucket>
VITE_FIREBASE_MESSAGING_SENDER_ID=<Firebase messaging sender ID>
VITE_FIREBASE_APP_ID=<Firebase web app ID>
VITE_FIREBASE_MEASUREMENT_ID=<Firebase measurement ID, if available>
VITE_API_BASE_URL=<deployed Firebase API function URL ending in /api>
VITE_USE_FIREBASE_EMULATORS=false
```

For example, after deploying the Firebase function, `VITE_API_BASE_URL` will normally look like `https://us-central1-<project-id>.cloudfunctions.net/api`. Copy the exact URL printed by Firebase CLI and do not add a trailing slash. The frontend adds `/api/...` to this value. The Firebase web configuration and API URL are public client values; **do not add `GOOGLE_AI_STUDIO_API_KEY` to Vercel**.

Before deploying the frontend, deploy the Functions backend and configure its environment. Create `functions/.env.<firebase-project-id>` (this is ignored by Git) with:

```dotenv
GEMINI_MODEL=gemini-3.5-flash-lite
CLIENT_APP_URL=https://<your-production-domain>
ALLOWED_ORIGINS=https://<your-production-domain>
```

If you use a Vercel preview URL, add each preview origin to `ALLOWED_ORIGINS` as an exact comma-separated origin. Do not include trailing slashes. Set `RESEND_API_KEY` and `BRIEFREADY_FROM_EMAIL` only if outbound invitation and notification emails are required.

The Google AI key is a Firebase backend secret, not a Vercel variable. Create a key in Google AI Studio and set it without putting it in source control. Firebase CLI may prompt for the secret value if it has not been created yet:

```bash
npx firebase-tools functions:secrets:set GOOGLE_AI_STUDIO_API_KEY --project <firebase-project-id>
```

The deployed function declares this secret binding, so set the key before deploying Functions. At runtime, parsing automatically switches to the fallback if no key is available locally, Google AI Studio reports quota exhaustion or another provider error, or its response is invalid. `ALLOWED_ORIGINS` is enforced by the API's CORS middleware; include the exact Vercel production origin and any preview origins you plan to use.

Deploy the backend and Firestore rules from the repository root:

```bash
npx firebase-tools deploy --only functions,firestore:rules --project <firebase-project-id>
```

Then set the Vercel environment variables, import the repository with Root Directory `BriefReady-Frontend`, Framework Preset `Vite`, Build Command `npm run build`, and Output Directory `dist`. Environment variable changes are applied only to new deployments, so redeploy after changing them.

Also add the production Vercel domain to Firebase Authentication → Settings → Authorized domains. Add preview domains there too if you need Firebase sign-in on preview deployments. Cloud Functions for Firebase deployment requires the Firebase project to be on the Blaze plan.

## Checks

```bash
cd functions && npm run build && npm test
cd ../BriefReady-Frontend && npm run build && npm test
```

The Functions tests include fallback and AI failure handling, timeline question selection, and mapping client timeline answers back into the saved brief.
