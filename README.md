# Agent Passport

**Identity-aware spend governance for Stripe Projects.**

[Stripe Projects](https://docs.stripe.com/projects) provisions third-party services — Auth0, Neon, Vercel, OpenRouter, ElevenLabs — into your own provider accounts and consolidates the billing through Stripe. It gives a company one bill for its whole agent stack.

What it does *not* give you is **who is allowed to spend it**.

Agent Passport is that layer. Every agent resource is bound to an Auth0 organization identity. When headcount changes, Passport rebalances the entire provisioned stack.

| Stripe Projects service | What Passport does on a headcount change |
|---|---|
| `auth0/client` | `stripe projects rotate` — revoke departed agents' credentials |
| `openrouter/api` | `stripe projects billing update --limit --provider openrouter` |
| `elevenlabs/tts` | `stripe projects billing update --limit --provider elevenlabs` |
| `vercel/project` | `stripe projects remove` — deprovision idle agent hosting |
| `neon/postgres` | `stripe projects downgrade` — shrink agent memory tier |

**The loop:** Auth0 member quit/hire → Passport policy → Stripe Projects + Subscriptions API → `stripe listen` webhook → Live Event Log.

Demo narrative: Notion offboards 2 engineers and hires 1. Net Δ −1 fans out across all five services in one shot, live on screen.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Auth0 `@auth0/nextjs-auth0` v4 + Management API
- Stripe CLI 1.44+ with the `projects` plugin
- In-memory event bus streamed over SSE

## Setup

### 1. Stripe CLI + Projects plugin

```bash
npm i -g @stripe/cli      # already installed: stripe 1.44.1
stripe --version          # Projects needs >= 1.43.3

stripe login              # opens a browser — must be done before plugin install
stripe plugin install projects
```

> Use a **real Stripe account, not a sandbox.** Projects provisions real resources; spend limits require an attached payment method, so a sandbox gives you *no* cost protection. Set a cap immediately:
> ```bash
> stripe projects billing add
> stripe projects billing update --limit 25
> ```

### 2. Provision Auth0 through Stripe Projects

```bash
stripe projects init agent-passport     # must run before link/add
stripe projects catalog auth0 --json    # confirm the slug before typing it
stripe projects add auth0/client
stripe projects env --pull
```

This writes `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` into `.env` — exactly the names `@auth0/nextjs-auth0` v4 reads, so no renaming needed.

Two things Projects does **not** do for you:

```bash
# 1. Session cookie key (not a provider credential)
echo "AUTH0_SECRET=$(openssl rand -hex 32)" >> .env
```

2. **Set the callback URLs** in the Auth0 dashboard:
   - Allowed Callback URLs: `http://localhost:3000/auth/callback`
   - Allowed Logout URLs: `http://localhost:3000`

> ⚠️ SDK v4 uses `/auth/callback`. Pre-v4 tutorials show `/api/auth/callback`, which produces `Callback URL mismatch`.

### 3. Provision the rest of the agent stack (optional but great for the demo)

```bash
stripe projects add openrouter/api
stripe projects add elevenlabs/tts
stripe projects add neon/postgres
stripe projects add vercel/project
stripe projects env --pull
stripe projects env           # list the real variable NAMES that landed
```

Run `stripe projects link <provider>` ahead of time so the browser OAuth handoffs happen at your desk, not on the projector.

### 4. Stripe payments webhooks (separate from Projects)

```bash
npm run stripe:listen
# = stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the printed `whsec_...` into `.env.local` as `STRIPE_WEBHOOK_SECRET`, then add your test keys:

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_DEMO_SUBSCRIPTION_ID=sub_...
```

Fire a fake event any time:

```bash
stripe trigger customer.subscription.updated
```

### 5. Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo commands

```bash
# Trigger the fan-out (dry-run until Stripe keys are set)
curl -X POST http://localhost:3000/api/passport/fanout \
  -H 'Content-Type: application/json' \
  -d '{"quitCount":2,"hireCount":1}'

# What's actually wired up?
curl http://localhost:3000/api/health/integrations

# Hardcoded WorkOS fixtures (no signature) — verify seat map + Live Event Log
curl -X POST http://localhost:3000/api/webhooks/workos/fixture \
  -H 'Content-Type: application/json' \
  -d '{"fixture":"deleted"}'
```

## Demo Setup (WorkOS Directory Sync)

Real Directory Sync webhooks via WorkOS **Test Directory** — not mocked data.

### What you must do in the WorkOS dashboard (cannot be automated)

1. Create / sign in to a [WorkOS](https://dashboard.workos.com) account (or open the one Stripe Projects provisioned).
2. Create an **Organization** (e.g. `Notion Demo`).
3. Under that org → **Directory Sync** → create a **Test Directory** connection.
4. Copy API credentials into `.env.local` (API key / client id may already exist from Stripe Projects):

```bash
WORKOS_API_KEY=sk_test_...
WORKOS_CLIENT_ID=client_...
WORKOS_WEBHOOK_SECRET=          # paste after step 6 below
```

5. Seed **4–5 fake employees** across **Engineering** and **Marketing** in the Test Directory UI before the live demo.

6. Expose localhost and register the webhook:

```bash
# Terminal A — Next.js
npm run dev

# Terminal B — public HTTPS tunnel
ngrok http 3000
```

Copy the `https://….ngrok-free.app` URL. In WorkOS Dashboard → Organizations → [org] → Directory Sync → Test Directory, set the webhook endpoint to:

```
{ngrok_url}/api/webhooks/workos
```

Paste the webhook **signing secret** into `.env.local` as `WORKOS_WEBHOOK_SECRET`, then restart `npm run dev`.

### Live demo check

1. Open [http://localhost:3000](http://localhost:3000) (Seat Map + Live Event Log).
2. In the Test Directory UI, toggle one employee **inactive** (or delete).
3. Within ~1–2 seconds you should see the WorkOS event in the Live Event Log and the seat flip to reclaimed on the map.
4. Optional hire: create a user in Test Directory — Passport prefers the **idle pool** before buying a new Stripe seat.

### Local verification without ngrok

```bash
curl -X POST http://localhost:3000/api/webhooks/workos/fixture -d '{"fixture":"deleted"}' -H 'Content-Type: application/json'
curl -X POST http://localhost:3000/api/webhooks/workos/fixture -d '{"fixture":"created"}' -H 'Content-Type: application/json'
```

Until `WORKOS_WEBHOOK_SECRET` is set, `POST /api/webhooks/workos` also accepts unsigned JSON for local poking. Once the secret is set, signature verification is required.

## Demo Setup (Auth0 Log Stream)

Genuine Auth0 tenant events (M2M client-credentials exchanges, Management API calls) via a **Custom Webhook** log stream — not mocked.

### Dashboard steps

1. Generate a shared token and put it in `.env.local`:

```bash
AUTH0_LOG_STREAM_TOKEN=$(openssl rand -hex 24)
# restart npm run dev after saving
```

2. Expose localhost (same tunnel as WorkOS is fine):

```bash
ngrok http 3000
```

3. In [Auth0 Dashboard](https://manage.auth0.com) → **Monitoring → Streams → Create Stream → Custom Webhook**:
   - **Payload URL:** `{ngrok_url}/api/webhooks/auth0`
   - **Authorization Token:** the same value as `AUTH0_LOG_STREAM_TOKEN` (Auth0 sends it in the `Authorization` header; `Bearer ` prefix is optional)
   - **Content Format:** JSON Array (or JSON Object with a `logs` field)
   - Filter categories: include **Authorization** / **Management API** / **Success Exchange** if available so you get `seccft` (client credentials) and `sapi` (Management API) without every login

4. Trigger a test M2M token request from our backend (WorkOS deactivate → Auth0 scope check, or any Management API / client-credentials call) and confirm the log stream event lands within a few seconds.

> Auth0 **batches** log stream deliveries — expect a short delay versus WorkOS webhooks. Do not assume Auth0 stage lighting is instantaneous.

### Local poke (confirms receiver + stage wiring)

```bash
curl -X POST http://localhost:3000/api/webhooks/auth0 \
  -H "Authorization: Bearer $AUTH0_LOG_STREAM_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"logs":[{"log_id":"test","type":"seccft","description":"Success Exchange with Client Credentials"}]}'
```

Watch the Next.js terminal for `[auth0-log-stream] raw type=…` lines — use those codes to refine the filter if your tenant emits different type codes.

## Gotchas worth knowing

- `.projects/state.local.json` **is** committed despite the `.local` name — teammates need it.
- `stripe projects remove` is destructive; it deprovisions the real resource.
- `stripe projects add` on a provider where you already have an account under your Stripe email can return `requestAccount failed with status 403 (provider_failure)`. Fallback: create the key by hand and run `stripe projects variables set <name> --env-key <KEY>`.
- There is no `stripe projects deploy`. Deployment stays with the provider CLI (`vercel --prod`).

## Build progress

1. ✅ Scaffold + Dashboard UI (Stripe navy/blurple)
2. ⏭ Organizations + Billing screens
3. 🔧 Auth0 wired to real Stripe Projects slugs — awaiting `stripe login`
4. Stripe CLI webhook loop
5. Live Event Log (SSE) UI
