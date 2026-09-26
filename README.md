# Yatra Nepal

A travel booking platform for Nepal — tour packages, flights, expeditions,
trekking, spiritual & cultural tours, adventure, and city/wildlife/lake tours.
Web app first, mobile app later.

> Replace the name "Yatra Nepal" with your real product name throughout.

## Tech stack
- TypeScript everywhere
- Next.js (web frontend) · NestJS (backend API) · PostgreSQL (database)
- React Native / Expo (mobile, later)
- Monorepo via npm workspaces

## Structure
```
yatra-nepal/
├── apps/
│   ├── web/          Next.js frontend
│   └── api/          NestJS backend API
├── packages/
│   └── shared/       Shared TypeScript types (@yatra/shared)
├── CLAUDE.md         Project context for Claude Code
└── package.json      Workspace root
```

## Getting started

Requirements: Node.js 20+, PostgreSQL 14+.

```bash
# 1. Install everything (also builds the shared package)
npm install

# 2. Configure — then fill in DATABASE_URL, JWT_SECRET and the seed admin
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 3. Create the database tables and a first admin (plus sample trips)
cd apps/api && npx prisma migrate deploy && npx prisma db seed && cd ../..

# 4. Run the API (http://localhost:4000) and the website (http://localhost:3000)
npm run dev:api
npm run dev:web
```

Sign in with the seed admin and open **/admin** to manage trips, dates, photos,
bookings, promo codes, pages and the journal.

Useful commands:

| Command | What it does |
| --- | --- |
| `npm test --workspace=api` | API unit tests |
| `npm run lint` | Lint both apps |
| `npm run typecheck --workspace=web` | Type-check the website |
| `npm run db:demo-departures --workspace=api` | Add future departure dates to sample trips |

## Deployment
See **[DEPLOYMENT.md](DEPLOYMENT.md)** — Vercel + Railway or a single Docker Compose
server, the full environment variable list, and a pre-launch checklist.

## Build order (roadmap)
1. Project skeleton ✅ (this)
2. Database schema + core entities
3. Auth (registration, login, JWT)
4. Tour package listing + detail pages
5. Booking flow + availability (no double-booking)
6. Payment integration (eSewa, Khalti, Stripe)
7. Search & filtering
8. Admin / operator panel
9. Mobile app

## Notes
- Store money as integers in the smallest unit (paisa/cents) + a currency code.
- Store all timestamps in UTC.
- Never commit secrets. Verify all payments server-side.
