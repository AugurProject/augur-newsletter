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

| Path | Shown when |
| --- | --- |
| `/newsletter/check-inbox/` | the form was accepted (form posts without JavaScript) |
| `/newsletter/invalid/` | the address was rejected, or a confirmation or unsubscribe link is broken |
| `/newsletter/error/` | the manager couldn't save it, or too many tries |
| `/newsletter/confirmed/` | a confirmation link worked (also on a second click) |
| `/newsletter/expired/` | a confirmation link is older than 7 days |
| `/newsletter/unsubscribe/?t=<token>` | the footer link was clicked; the page asks, then posts to `MANAGER_URL/u/<token>` |
| `/newsletter/unsubscribed/` | unsubscribing worked |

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

Built: the data model, signup with double opt-in, confirm and unsubscribe (including one-click), the send queue and worker, the SES mailer, the SNS webhook, admin sign-in, the app shell, and the Campaigns (list), Subscribers (counts) and Settings (sender details) screens.

Next: the campaign editor with test send and the send dialog, the campaign report, the full subscribers screen with export, import and data deletion, the sending checks and setup wizard, and the confirmation email copy and site pages from the screens work.

## Open items

- Off-server backups: where the nightly copies go.
- The worker waits for the web server so only one process applies migrations; keep it that way when changing the compose file.
- Events keep the email address of a subscriber whose data was later deleted; clear those when data deletion is built.
