# CorE.dev – Onchain Habit Tracker

A hybrid Web2/Web3 habit tracking application. Daily habit data lives in MongoDB; reputation, commitments, and milestones are recorded on Solana.

## Philosophy

- Professional, fast, minimal UI
- Data-first approach
- No guilt-shaming UX
- Consistency over perfection
- Private by default

## Architecture

**Hybrid model:**
- **Web2 layer** – MongoDB stores all habits, daily logs, streaks, and analytics. No wallet popups for routine actions.
- **Web3 layer** – Solana program manages non-transferable reputation tokens, commitment locks, milestone proofs, and slashing mechanics.

## Tech Stack

**Frontend (`/frontend`)**
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- `@solana/wallet-adapter-react` (Phantom and other wallets)
- `@coral-xyz/anchor` (program client)

**Backend (`/backend`)**
- Shared MongoDB models and utilities (TypeScript)
- Mongoose ODM

**Auth**
- Wallet-signature authentication (sign message → verify with `tweetnacl` → issue JWT)
- No email/password — wallet address is the identity

**Solana Program (`/solana`)**
- Anchor framework (Rust)
- Program ID: `AxECXhXPyt31Mt2VECsjSuN8KdV4c8uEDds2StUfEYNo`
- Deployed on Devnet
- Non-transferable (soulbound) reputation tokens
- Difficulty modes: Easy / Commitment / Hardcore
- SOL staking + slashing for Commitment/Hardcore modes

## Project Structure

```
/frontend               # Next.js application
  /app
    /auth               # Login / signup (wallet)
    /dashboard          # Main habit grid + analytics
    /profile            # User profile & stats
    /solana-demo        # On-chain interaction demo
    /api
      /auth             # wallet-auth, wallet-login, wallet-signup, me, logout
      /habits           # CRUD for habits
      /logs             # Daily log entries
      /profile          # Profile read/update + stats
      /difficulty       # Set difficulty level
      /wallet           # Wallet connect
  /components           # HabitGrid, Analytics, DifficultySelector, ReputationStats, WalletButton, ...
  /hooks                # useSolanaProgram
  /lib                  # Auth, DB, Solana utilities + IDL
  /models               # User, Habit, DailyLog (Mongoose)
  /utils                # Constants, dateUtils, statsUtils

/backend                # Shared models and lib (MongoDB + Solana utils)
  /models
  /lib

/solana                 # Anchor program
  /programs/reputation-token/src/lib.rs
  /tests
  /target/idl
```

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (free tier works)
- Solana CLI + Anchor CLI (for program development)

### Frontend

```bash
cd frontend
npm install
```

Create `.env.local` in `frontend/`:

```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/habittracker
JWT_SECRET=<32-byte hex secret>
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_SOLANA_PROGRAM_ID=AxECXhXPyt31Mt2VECsjSuN8KdV4c8uEDds2StUfEYNo
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and connect your Solana wallet to get started.

### Solana Program (optional, already deployed on Devnet)

```bash
cd solana
yarn install
anchor build
anchor deploy --provider.cluster devnet
```

## Features

- Wallet-based authentication (sign message, no passwords)
- Create and manage habits
- Daily habit logging with monthly grid view
- Analytics: streaks, completion rates, monthly stats
- On-chain reputation tokens (non-transferable)
- Difficulty modes with SOL commitment staking
- Milestone rewards at 7d / 30d / 90d streaks
- Slashing mechanics for missed commitments
- Profile page with stats overview
- Timezone-aware logging

## API Routes

| Route | Method | Description |
|---|---|---|
| `/api/auth/wallet-auth` | POST | Unified wallet sign-in / sign-up |
| `/api/auth/me` | GET | Current user info |
| `/api/auth/logout` | POST | Clear session |
| `/api/habits` | GET / POST | List or create habits |
| `/api/habits/[id]` | PUT / DELETE | Update or delete a habit |
| `/api/logs` | GET / POST | Fetch or record daily logs |
| `/api/profile` | GET / PUT | Read or update profile |
| `/api/profile/stats` | GET | Habit statistics |
| `/api/difficulty/set` | POST | Set difficulty level |
| `/api/wallet/connect` | POST | Register wallet connection |

## Deployment

Designed for Vercel:

1. Push to GitHub
2. Import to Vercel
3. Add environment variables (see `.env.local` above)
4. Deploy

## Security

- Wallet-signature verification with `tweetnacl` (no passwords stored)
- JWT-based session (HTTP-only cookie)
- User data isolation at the DB query level
- Protected API routes — all routes verify JWT before any DB access
- No hardcoded secrets

## Documentation

Full docs are in `/private/`:

- [Architecture](private/ARCHITECTURE.md)
- [Hybrid Web3 Guide](private/HYBRID_WEB3_GUIDE.md)
- [Solana Integration Guide](private/SOLANA_INTEGRATION_GUIDE.md)
- [API Reference](private/API.md)
- [Deployment](private/DEPLOYMENT.md)
- [Wallet Auth Migration](private/WALLET_AUTH_MIGRATION.md)

## License

Private project
