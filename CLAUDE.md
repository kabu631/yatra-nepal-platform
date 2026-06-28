# Yatra Nepal — Travel Booking Platform

> Rename "Yatra Nepal" everywhere to your real product name before launch.

## What we are building
A travel booking platform for Nepal, similar in concept to MakeMyTrip. Web app
first, mobile app later. Bookable services:
- Tour packages
- Flights
- Expeditions
- Spiritual & cultural tours
- Adventure
- Trekking
- Tour & travel (city tours, wildlife tours, lake tours, etc.)

Many customers (expeditions, trekking) will be foreign tourists, so the platform
must support international payment cards as well as local Nepali gateways.

## Tech stack (decided — do not change without discussion)
- **Language:** TypeScript everywhere
- **Frontend (web):** Next.js (App Router) — chosen for SEO, critical for travel
- **Backend (API):** NestJS
- **Database:** PostgreSQL (with PostGIS later for geospatial queries)
- **Mobile (later):** React Native / Expo
- **Structure:** Monorepo using npm workspaces

## Repo structure
```
yatra-nepal/
├── apps/
│   ├── web/          Next.js frontend
│   └── api/          NestJS backend
├── packages/
│   └── shared/       Shared TypeScript types (@yatra/shared)
```

## Conventions
- Shared domain types (User, Booking, TourPackage, Payment, etc.) live in
  packages/shared and are imported by both web and api. One source of truth.
- Use TypeScript strict mode everywhere.
- Money: store amounts in the smallest currency unit (paisa) as integers, never
  floats. Always store the currency code alongside.
- Dates/times: store in UTC, convert at display time.
- Never commit secrets. Use .env files (git-ignored) and .env.example for docs.

## Critical business logic to get right
- **No double-booking.** Seat/slot availability for flights, treks, and
  expeditions must be handled with proper database transactions and locking.
- **Payments:** plan for eSewa, Khalti (local) and international cards (Stripe or
  similar). Never trust client-side payment confirmation — verify server-side.
- **Security:** hash passwords (argon2/bcrypt), validate all input, rate-limit
  auth endpoints.

## Build order
1. Project skeleton (this) ✅
2. Database schema + core entities
3. Auth (registration, login, JWT)
4. Tour package listing + detail
5. Booking flow + availability logic
6. Payment integration
7. Search & filtering
8. Admin panel
9. Mobile app
