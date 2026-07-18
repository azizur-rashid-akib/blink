# Blink

Blink is a private, text-only direct messaging application built with Next.js 15, TypeScript, PostgreSQL, Prisma, Auth.js, Pusher Channels, Tailwind CSS, Radix/shadcn-style UI primitives, and Framer Motion.

Users sign up and sign in with only a unique username and a 4–8 digit PIN. There are no email addresses, phone numbers, photos, videos, files, voice messages, posts, followers, or public feeds.

## Included

- Username + PIN registration and login
- bcrypt PIN hashing with 12 rounds
- Distributed login, registration, and message rate limits through Upstash Redis
- One-to-one conversations with a database-enforced unique direct-message pair
- Instant username search with debounce
- Real-time messages, typing, seen receipts, inbox updates, and app-wide presence through private Pusher channels
- Optimistic sends with scoped idempotency keys and retry UI
- Delivered and seen states
- Replies, Unicode emoji, copy, sender-only hard deletion, timestamps, and right-click context actions
- Desktop browser notifications
- Online and last-seen state
- Responsive desktop, tablet, and mobile layouts
- Eight saved color themes plus a locally remembered light/dark appearance
- Profile, display name, bio, PIN change, logout, and permanent account deletion
- One-minute Vercel cleanup cron for expired messages
- Security headers, same-origin checks on mutations, server-side Zod validation, React-safe text rendering, secure Auth.js cookies, and PostgreSQL cascades

## Message expiration model

A message has no expiration time until the recipient first sees it. The first atomic seen update sets both `seenAt` and `expiresAt = seenAt + 24 hours`.

At `expiresAt`:

1. The client removes the message on a local expiration timer.
2. Every server query excludes the message, so it cannot reappear after a refresh.
3. The Vercel cron permanently deletes the row on its next one-minute run.

This gives exact product-level disappearance at 24 hours and physical database deletion within the cron interval. A platform that requires physical row deletion at the exact second should replace the cron with a delayed-job service while keeping the same `expiresAt` contract.

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL from Neon, Supabase, or another provider
- Pusher Channels app
- Upstash Redis database for production rate limiting
- Vercel account for the included cron deployment

## Local setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`.

Generate a secure Auth.js secret and cron secret:

```bash
openssl rand -base64 32
openssl rand -base64 32
```

Create the database schema:

```bash
npm run db:migrate
```

Start the application:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string with SSL enabled in production |
| `AUTH_SECRET` | Auth.js signing/encryption secret |
| `AUTH_TRUST_HOST` | Set to `true` on Vercel and other trusted reverse proxies |
| `PUSHER_APP_ID` | Server-side Pusher app ID |
| `PUSHER_KEY` | Server-side Pusher key |
| `PUSHER_SECRET` | Server-side Pusher secret |
| `PUSHER_CLUSTER` | Pusher cluster |
| `NEXT_PUBLIC_PUSHER_KEY` | Browser-safe Pusher key |
| `NEXT_PUBLIC_PUSHER_CLUSTER` | Browser-safe Pusher cluster |
| `UPSTASH_REDIS_REST_URL` | Upstash REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash REST token |
| `CRON_SECRET` | Bearer secret used by Vercel Cron |

The app remains usable without Upstash during local development. Production deployments should configure it so brute-force protection is shared across all serverless instances.

## Pusher setup

1. Create a Channels app.
2. Copy the app credentials into the matching environment variables.
3. Keep channel authorization enabled at `/api/realtime/pusher/auth`.
4. No Pusher client events are required. Typing events are authenticated and published by the server.

Blink uses:

- `private-user-{userId}` for inbox events
- `private-conversation-{conversationId}` for messages, seen receipts, deletions, and typing
- `presence-user-{userId}` for app-wide online state visible only to the user and existing conversation partners

## Database and migrations

The initial migration is committed at:

```text
prisma/migrations/0001_init/migration.sql
```

Useful commands:

```bash
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:studio
```

Use `db:migrate` while developing and `db:deploy` in CI or production.

## Deploy to Vercel

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Add every variable from `.env.example` to the Vercel project.
4. Set `DATABASE_URL` to the pooled/serverless PostgreSQL connection string recommended by the provider.
5. Run `npm run db:deploy` against the production database before or during the first deployment.
6. Deploy.

`vercel.json` invokes `/api/cron/cleanup` every minute. Vercel sends `Authorization: Bearer $CRON_SECRET` when the project variable is configured.

The default build command is:

```bash
npm run build
```

The default start command is:

```bash
npm run start
```

## Verification

```bash
npm run typecheck
npm run lint
npm audit
npm run build
```

## Security notes

- PINs are numeric-only, validated on the server, and never stored in plaintext.
- Login responses are intentionally generic to reduce username/PIN probing.
- A dummy bcrypt comparison reduces timing differences for unknown usernames.
- Auth.js handles credential sign-in CSRF tokens and secure session cookies.
- Custom mutation routes reject cross-origin browser requests.
- React escapes message text; Blink never renders user text as HTML.
- Control characters are stripped, lengths are capped, and every write is validated with Zod.
- Pusher private and presence subscriptions are authorized against the active session and database membership.
- Account deletion requires the current PIN and removes every connected conversation and message in a transaction.
- The CSP blocks media, objects, framing, camera, microphone, location, payment, and USB access.

Because Blink intentionally collects no recovery email or phone number, a forgotten PIN cannot be reset by the application. Communicate this clearly before launch.

## Project structure

```text
app/                 App Router pages, layouts, error states, and API routes
components/          Chat, authentication, settings, and UI components
actions/             Server actions
hooks/               Debounce and presence lifecycle hooks
lib/                 Auth helpers, Prisma, Pusher, rate limits, validation, security
prisma/              Schema and committed migrations
server/              Server-side chat queries and DTO mapping
types/               Session and chat TypeScript contracts
utils/               Shared expiration logic
```

## Main scripts

| Script | Action |
| --- | --- |
| `npm run dev` | Start Next.js with Turbopack |
| `npm run build` | Generate Prisma Client and create a production build |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run strict TypeScript validation |
| `npm run lint` | Run ESLint |
| `npm run check` | Run typecheck and lint |
| `npm run db:migrate` | Create/apply a development migration |
| `npm run db:deploy` | Apply committed migrations in production |
| `npm run db:studio` | Open Prisma Studio |
