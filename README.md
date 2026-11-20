# Augur newsletter

The campaign manager behind the Augur newsletter: subscriber lists with double opt-in, campaigns, sending through AWS SES, and bounce and complaint handling. It runs on one VPS at `newsletter.augur.net`; the signup form and the result pages live on augur.net.

## Stack

| Part | Choice | Why |
| --- | --- | --- |
| Runtime | Bun 1.4 | Same toolchain as the design system; built-in SQLite, password hashing and test runner |
| Web | Astro (server output, Node adapter) with React islands | Same framework as augur.net; screens render on the server, React only where a screen needs it |
| UI | `@augurproject/design-system` v0.4.0 (release tarball) and `src/styles/app.css` from the canvas | Same components and tokens as the design |
| Database | SQLite through Drizzle ORM | One file on one server; typed schema and SQL migrations in `drizzle/` |
| Email | React Email templates, sent with the SES v2 API over HTTPS | Table-based HTML from components; no SMTP ports needed on the VPS |
| Events | SNS posts to `/hooks/ses`, signature checked | Bounces and complaints suppress addresses automatically |
| Hosting | Docker Compose: web, worker, Caddy | Caddy handles TLS; the worker sends at the account's rate |

## Layout

```
src/
  env.ts              deploy-time settings, checked at start-up
  db/                 schema and connection (migrations run on open)
  lib/                subscriptions, sending, SES mailer, SNS webhook, auth, settings
  emails/             React Email templates (newsletter, confirmation)
  pages/              admin screens, public endpoints (/api/subscribe, /c, /u, /hooks/ses)
  styles/app.css      layout styles ported from the canvas
worker/index.ts       send loop, a separate process
scripts/admin.ts      add an admin or reset a password
deploy/               Dockerfile, compose.yaml, Caddyfile, backup.sh
tests/                bun test, offline
```

## Run it locally

```sh
bun install
cp .env.example .env        # MAIL_TRANSPORT=log: nothing leaves your machine
bun run admin:add you@example.com
bun run dev                 # http://localhost:4321
bun run worker              # in a second terminal, to process sends
```

Checks: `bun test`, `bun run typecheck`, `bun run lint`, `bun run build`. Tests use an in-memory database and the log transport, and fail on any network call.

## Prototype

The clickable prototype of every screen from the design canvas is a standalone static site, separate from the manager: sample data only, no sign-in, no server. `bun run dev:prototype` runs it locally at http://localhost:4340 (alongside the manager's dev server), `bun run build:prototype` writes it to `dist-prototype/`, and `bun run deploy:prototype` publishes it publicly to Cloudflare as `augur-newsletter-prototype` (run `wrangler login` once first). A floating panel in the corner switches the screen, the sample state (first run, ready, sending, paused by AWS) and the theme; it collapses to a small pill with previous and next buttons, can move to the other corner, and Esc hides it. Nothing there is saved or sent.

The screens live in `src/prototype/` as React components using the design system's Button and Dialog, with sample data in `samples.ts`. When a real screen is built, start from its prototype component and swap the sample data for the database. The augur.net pages there are reference copies; they get built in the website repo.

## Where values live

- **Server environment** (`deploy/.env`): secrets and per-server values, such as `APP_SECRET`, AWS keys and region, the SNS topic, the site and manager addresses. See `.env.example` and `src/env.ts`.
- **Settings screen**: sender details people other than developers change: from name and address, reply-to, postal address, privacy policy link and revision. Campaigns can't be scheduled until all of them are filled in; test sends work meanwhile.
- **Admins**: added on the server with `bun run admin:add`. There is no email password reset by design.

## How mail flows

1. The augur.net form posts `email` (plus an empty `nickname` honeypot) to `POST /api/subscribe`, as a form post or as JSON with `Accept: application/json`. The address is stored as pending and a confirmation email goes out. The answer never says whether the address was already on the list.
2. The confirmation link (`/c/<token>`, valid 7 days) confirms the address.
3. A scheduled campaign is turned into one queued delivery per confirmed subscriber. The worker sends them at `SEND_RATE_PER_SECOND`, retries throttling with backoff, and holds the campaign if SES pauses the account.
4. Every campaign email carries `List-Unsubscribe` and `List-Unsubscribe-Post` for one-click unsubscribe, and a footer link.
5. SNS events mark hard bounces and complaints as suppressed at once, and soft bounces after three.

## Pages augur.net needs

The manager redirects to the public site for every result, so those pages share the site's look. The website must serve these under `SITE_URL`:

| Path | Shown when | Canvas artboard |
| --- | --- | --- |
| `/newsletter/subscribed/` | the form was accepted (form posts without JavaScript) | FooterSignup |
| `/newsletter/invalid/` | the address was rejected | FooterSignup (error) |
| `/newsletter/error/` | the manager couldn't save it, or too many tries | |
| `/newsletter/confirmed/` | a confirmation link worked | Confirm |
| `/newsletter/confirm-used/` | the link was used before, or the address has since unsubscribed | ConfirmUsed |
| `/newsletter/confirm-expired/` | the link is older than 7 days; its form posts to `/api/subscribe` again | ConfirmExpired |
| `/newsletter/confirm-invalid/` | the link is broken | ConfirmInvalid |
| `/newsletter/unsubscribe/?t=<token>` | the footer link was clicked; the page asks, then posts to `MANAGER_URL/u/<token>` | Unsubscribe |
| `/newsletter/unsubscribed/` | unsubscribing worked | Unsubscribe (done) |
| `/newsletter/already-unsubscribed/` | the address was already off the list | UnsubscribeAlready |
| `/newsletter/unsubscribe-invalid/` | the unsubscribe link is broken | UnsubscribeInvalid |

JSON answers from `/api/subscribe` are `{"result": "subscribed" | "invalid" | "error"}`.

## Deploy

On the VPS, with Docker installed and DNS for `newsletter.augur.net` pointing at it:

```sh
cp deploy/.env.example deploy/.env    # fill it in
docker compose -f deploy/compose.yaml up -d --build
docker compose -f deploy/compose.yaml exec web bun run admin:add you@example.com
```

Then set up SES (domain identity, DKIM, custom MAIL FROM, DMARC, a configuration set publishing to an SNS topic subscribed to `https://newsletter.augur.net/hooks/ses`), as the architecture doc describes. Until AWS grants production access, SES only delivers to addresses verified in the console, which is enough to test the whole loop.

Add `deploy/backup.sh` to cron for nightly database copies.

## What's built and what's next

Built: the data model, signup with double opt-in, confirm and unsubscribe (including one-click), the send queue and worker, the SES mailer, the SNS webhook, admin sign-in, the app shell, the Campaigns (list), Subscribers (counts) and Settings (sender details) screens on real data, both emails, and the full prototype.

Next: wire the prototype's editor, report, subscribers, settings checks and setup wizard to real data, and build the augur.net pages listed above in the website repo.

## Open items

- The augur.net pages in the design show the subscriber's address. The manager sends only a token to the site, so either the site asks the manager for the address or the pages drop it.

- Off-server backups: where the nightly copies go.
- The worker waits for the web server so only one process applies migrations; keep it that way when changing the compose file.
- Events keep the email address of a subscriber whose data was later deleted; clear those when data deletion is built.
