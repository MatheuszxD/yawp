# Yawp

**Loud pays.** A social network built to share the fees its memecoin generates with the people who post, reply and show up.

Live at https://yawp-psi.vercel.app. Pushes to `main` deploy automatically on Vercel.

## Run it locally

```bash
npm install
DATABASE_URL=pglite: npm run dev     # in-memory Postgres, nothing to set up
```

Node 18.18 or newer. To use a real database, set `DATABASE_URL` to a Postgres connection string (see `.env.example`). Tables are created automatically on first connect.

## How it is built

| Part | Where |
|---|---|
| Pages and UI | `src/app`, `src/components` (Next.js, Tailwind, Framer Motion, Recharts) |
| Client state | `src/lib/store.ts`: loads `/api/state`, sends actions to `/api/rpc`, refreshes every 20 seconds |
| Server | `src/app/api/*` route handlers, logic in `src/lib/server` |
| Database | Postgres on Neon. Schema in `src/lib/server/schema.ts` |
| Accounts | Email and password, scrypt hashes, HTTP-only session cookie (`src/lib/server/auth.ts`) |
| Wallet | Solana Wallet Adapter with Wallet Standard discovery. Only the public address is stored |
| Settings | `src/lib/config.ts` and environment variables |

## Rewards

```
pool   = fees actually received by the project in the week × community share
share  = your points ÷ everyone's points   (capped per account)
payout = pool × share
```

Points and XP are granted on the server in `src/lib/server/actions.ts` and recorded in `point_events`. Daily limits, reputation scaling, first-like-only scoring, duplicate and spam detection and rate limits are all enforced there.

**Payouts are not implemented.** `PAYOUTS_LIVE` in `src/lib/config.ts` is `false`, so the app shows points and never a balance. Turning payouts on needs: a record of fees received per week, a payout job that signs transfers from a project wallet, and a public ledger page.

## Launch checklist

Done in code:

- No sample or demo content anywhere. Every number, post and profile on the site comes from the database.
- Terms (`/terms`) and Privacy (`/privacy`) pages, linked from sign-up and the footer. Have a lawyer review them.
- Share card (`/opengraph-image`), `robots.txt`, `sitemap.xml`, 404 and error pages, security headers.
- Public state is cached for a few seconds per server instance; the feed pages back through older posts.

Still to do by the team:

- Set `NEXT_PUBLIC_TOKEN_CA`, chart and buy links in Vercel once the token exists, and fill `TOKEN.tokenomics` with the real allocation.
- Set `NEXT_PUBLIC_SITE_URL` to the final domain.
- Confirm `NEXT_PUBLIC_COMMUNITY_SHARE_PCT` (default 50). The site and the Terms state this number publicly.
- Email verification and email password reset need an email provider. Until then, members recover access through a linked wallet.
- Attachments are stored in Postgres (4 MB limit). Move them to object storage as usage grows.
- Payouts are not implemented (`PAYOUTS_LIVE = false`).
- Get legal advice. Paying users from token fees touches securities, money transmission, tax and consumer law in most jurisdictions.
