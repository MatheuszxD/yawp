# Yawp

**Loud pays.** A social network that shares the fees its memecoin generates with the people who post, reply and show up.

This is a working prototype. It runs entirely on mock data stored in the browser; balances, payouts and withdrawals are simulated and labelled as such.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Node 18.18 or newer. No environment variables are needed for the demo. Copy `.env.example` to `.env.local` when you are ready to connect services.

## Brand

| | |
|---|---|
| Name | Yawp (a loud, raw shout) |
| Ticker | $YAWP |
| Slogan | Loud pays. |
| Mark | A Y whose arms form an open mouth, with two sound arcs leaving it |
| Colours | Night `#0F0926` / `#1A1145`, Yolk `#FFD60A`, Shout `#FF3D8B`, Mint `#3DF2C0` (money only), Lilac `#F3F0FF` (light mode) |
| Type | Bricolage Grotesque (display), Instrument Sans (text) |
| Motion | One recurring idea: rings radiating outward, like sound |

Shortlist that lost: **Tamtam** ($TAM) and **Kooee** ($KOOEE). Check trademark, domain and ticker availability before committing to any name.

## What is in the app

| Route | What it does |
|---|---|
| `/` | Landing page: live feed demo in the hero, pool calculator, previews, FAQ |
| `/signup`, `/login` | Local demo accounts, honeypot and timing bot checks |
| `/feed` | Composer (text, image, video, GIF), For you and Following tabs |
| `/post/[id]`, `/u/[handle]` | Post detail with comments, profiles with follow and message |
| `/explore` | Search across people, posts and tags, trending topics |
| `/notifications`, `/messages`, `/bookmarks` | Simulated realtime activity, direct messages, saved posts |
| `/earn` | Balance, daily and weekly estimates, level, rank, charts, limits, withdraw, histories |
| `/missions` | Streak, daily missions, weekly competition, achievements, badges, milestones |
| `/leaderboard`, `/token` | Rankings, token page with configurable contract address |
| `/settings` | Profile, theme, wallet, muted accounts, reports, reset |

## How rewards work

```
pool   = fees actually received by the project in the week × community share
share  = your points ÷ everyone's points   (capped per account)
payout = pool × share
```

No fees received means no pool. Nothing is promised in advance. The share, caps, point values and daily limits are in `src/lib/config.ts`; the maths is in `src/lib/rewards.ts`.

Abuse controls in the prototype: daily caps per action, reputation multiplier, first-like-only scoring, duplicate and spam detection, posting rate limit, sign-up honeypot, reporting and muting. They run client-side here. `supabase/schema.sql` moves the caps into a `security definer` function so a modified client cannot bypass them.

## Where to plug in real services

| Concern | File | Notes |
|---|---|---|
| Database, auth, realtime | `src/lib/supabase.ts`, `supabase/schema.sql` | Each action in `src/lib/store.ts` maps to one call. Schema has RLS on every table. |
| Wallet | `src/components/wallet.tsx` | Real Solana Wallet Adapter using Wallet Standard discovery. A demo wallet is offered when none is installed. |
| Token | `src/lib/config.ts`, `.env.example` | Contract address, chart and buy links are env-driven and empty by default. |
| Payouts | `withdraw` in `src/lib/store.ts` | Currently simulated. Replace with a server-signed transfer. |

The app never asks for a seed phrase or private key and only reads the wallet's public address.

## Before going live

- Move every reward decision to the server. Client-side checks are for feel, not security.
- Add a real bot challenge at sign-up and a proper moderation queue.
- Get legal advice. Paying users from token fees touches securities, money transmission, tax and consumer law in most jurisdictions.
- Publish fee receipts and payouts on-chain so the transparency claim is verifiable.
