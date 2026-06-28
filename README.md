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
This skeleton defines the structure and shared types. The web and api apps still
need to be initialized with their framework CLIs (or by Claude Code). Suggested
next commands, run from the repo root:

```bash
# 1. Install workspace dependencies
npm install

# 2. Build the shared package so apps can import @yatra/shared
npm run build:shared

# 3. Initialize the apps (if not already scaffolded by Claude Code):
#    - Next.js in apps/web
#    - NestJS in apps/api
```

## Environment
Copy the example env files and fill in real values:
```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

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
