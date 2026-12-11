# CodeGuard AI

AI code review for GitHub pull requests. Install the GitHub App, open a PR, and CodeGuard posts a scored review comment and stores it in a dashboard.

```
PR opened → GitHub webhook → /api/github/webhook → BullMQ (Redis)
          → worker: fetch diff → Claude (structured tool output) → score
          → Postgres + comment on the PR → dashboard
```

## Run locally

```bash
cp .env.example .env          # fill in values (see below)
docker compose up -d          # Postgres + Redis
npm install
npx prisma migrate dev --name init
npm run dev                   # web app on :3000
npm run worker                # in a second terminal
```

Expose your local server so GitHub can reach it: `npx smee-client --url https://smee.io/YOURCHANNEL --target http://localhost:3000/api/github/webhook` (or ngrok).

## 1. Create the GitHub App

GitHub → Settings → Developer settings → GitHub Apps → New.

| Field | Value |
|---|---|
| Callback URL | `http://localhost:3000/api/auth/callback/github` |
| Setup URL | `http://localhost:3000/api/github/callback` (tick "Redirect on update") |
| Webhook URL | your smee/ngrok URL + `/api/github/webhook` |
| Webhook secret | any random string → `GITHUB_WEBHOOK_SECRET` |
| Permissions | Pull requests: Read. Issues: Read & write (PR comments). Contents: Read. Metadata: Read |
| Events | Pull request, Installation |

Then: copy the Client ID/secret into `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET`, note the App ID and slug, generate a private key, and put it in `GITHUB_APP_PRIVATE_KEY` with newlines written as `\n`.

## 2. Other keys

- `AUTH_SECRET`: run `npx auth secret`
- `ANTHROPIC_API_KEY`: from console.anthropic.com. `REVIEW_MODEL` selects the model.
- Stripe: create two recurring prices (Pro, Team), put their IDs in `STRIPE_PRICE_PRO/TEAM`. Webhook endpoint `/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Deploy

- **Web:** Vercel. Set all env vars, `APP_URL` to your domain, and update the GitHub App URLs.
- **Worker + Postgres + Redis:** Railway (or Fly/Render). Worker start command: `npm run worker`. Run `npx prisma migrate deploy` on release. Note `npm run worker` reads `.env`; in production set real env vars and use `tsx src/worker/index.ts`.

## Project layout

```
prisma/schema.prisma          users, installations, repos, reviews, findings
src/auth.ts                   Auth.js GitHub login, syncs User rows
src/lib/review.ts             prompt, structured output, scoring, comment format
src/lib/github.ts             GitHub App client, PR diff fetch, comment posting
src/lib/queue.ts              BullMQ queue
src/lib/plans.ts, stripe.ts   plan limits and billing helpers
src/worker/index.ts           background review processor
src/app/api/github/*          webhook receiver, install callback
src/app/api/stripe/*          checkout, portal, webhook
src/app/{page,dashboard,reviews/[id]}   UI
```

## Before real customers

- **Installation ownership:** `/api/github/callback` links an installation to whoever is signed in. Verify the user can access that installation (`GET /user/installations` with their OAuth token) so nobody can claim another account's install.
- Handle `installation_repositories` webhook events so repo lists stay in sync when users add or remove repos.
- Add inline line-level PR comments, a re-run button, per-repo settings (enable/disable, ignore paths), rate limiting, and error monitoring (Sentry).
- Add terms and a privacy policy: you send customers' code to an AI provider.
