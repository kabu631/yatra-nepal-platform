-- =====================================================================
-- Fix booking details schema
--
-- Problems fixed:
-- 1. BookingStatus enum missing HELD and FAILED_AFTER_PAYMENT values
-- 2. ServiceCategory enum missing HOTEL and BUS (guard with IF NOT EXISTS)
-- 3. UserRole enum missing EDITOR
-- 4. bookings table missing externalReference, holdExpiredAt, parentBookingId
-- 5. bus_details / flight_details / hotel_details have wrong structure
--    (linked to tour_packages via productId; must link to bookings via bookingId)
-- 6. bus_seat_reservations table does not exist
-- =====================================================================

-- ── 1. Enum additions (safe: IF NOT EXISTS) ──────────────────────────

ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'HELD';
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'FAILED_AFTER_PAYMENT';

ALTER TYPE "ServiceCategory" ADD VALUE IF NOT EXISTS 'HOTEL';
ALTER TYPE "ServiceCategory" ADD VALUE IF NOT EXISTS 'BUS';

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'EDITOR';

-- Enum value additions are committed immediately in PostgreSQL; subsequent
-- DDL in the same transaction can see the new values.

-- ── 2. Add missing columns to bookings ───────────────────────────────

ALTER TABLE "bookings"
    ADD COLUMN IF NOT EXISTS "externalReference" TEXT,
    ADD COLUMN IF NOT EXISTS "holdExpiredAt"     TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "parentBookingId"   TEXT;

-- Self-referential FK for add-on bookings (only when column did not exist yet)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bookings_parentBookingId_fkey'
  ) THEN
    ALTER TABLE "bookings"
      ADD CONSTRAINT "bookings_parentBookingId_fkey"
      FOREIGN KEY ("parentBookingId") REFERENCES "bookings"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ── 3. Rebuild bus_details ────────────────────────────────────────────
--
-- Old structure: (id, productId, operator, busType) → links to tour_packages
-- New structure: (id, bookingId, operatorRef, ticketRef, seatNumbers[],
--                 boardingPoint, dropoffPoint, busClass, travelDateTime)
--               → links to bookings (1-to-1)

DO $$
DECLARE col_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bus_details' AND column_name = 'bookingId'
  ) INTO col_exists;

  IF NOT col_exists THEN
    -- Drop old FK and unique index
    ALTER TABLE "bus_details" DROP CONSTRAINT IF EXISTS "bus_details_productId_fkey";
    DROP INDEX IF EXISTS "bus_details_productId_key";

    -- Drop old columns
    ALTER TABLE "bus_details"
      DROP COLUMN IF EXISTS "productId",
      DROP COLUMN IF EXISTS "operator",
      DROP COLUMN IF EXISTS "busType";

    -- Add new columns
    ALTER TABLE "bus_details"
      ADD COLUMN "bookingId"      TEXT        NOT NULL DEFAULT '',
      ADD COLUMN "operatorRef"    TEXT,
      ADD COLUMN "ticketRef"      TEXT,
      ADD COLUMN "seatNumbers"    TEXT[]      NOT NULL DEFAULT ARRAY[]::TEXT[],
      ADD COLUMN "boardingPoint"  TEXT,
      ADD COLUMN "dropoffPoint"   TEXT,
      ADD COLUMN "busClass"       TEXT,
      ADD COLUMN "travelDateTime" TIMESTAMP(3);

    -- Remove the temporary default now that the column exists
    ALTER TABLE "bus_details" ALTER COLUMN "bookingId" DROP DEFAULT;

    -- Unique constraint (1 bus_details per booking)
    ALTER TABLE "bus_details"
      ADD CONSTRAINT "bus_details_bookingId_key" UNIQUE ("bookingId");

    -- FK to bookings
    ALTER TABLE "bus_details"
      ADD CONSTRAINT "bus_details_bookingId_fkey"
      FOREIGN KEY ("bookingId") REFERENCES "bookings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- ── 4. Rebuild flight_details ─────────────────────────────────────────
--
-- Old structure: (id, productId, airline, flightClass) → tour_packages
-- New structure: (id, bookingId, airline, flightNumbers[], cabin,
--                 fareBreakdown JSON, segments JSON, passports JSON)

DO $$
DECLARE col_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'flight_details' AND column_name = 'bookingId'
  ) INTO col_exists;

  IF NOT col_exists THEN
    ALTER TABLE "flight_details" DROP CONSTRAINT IF EXISTS "flight_details_productId_fkey";
    DROP INDEX IF EXISTS "flight_details_productId_key";

    ALTER TABLE "flight_details"
      DROP COLUMN IF EXISTS "productId",
      DROP COLUMN IF EXISTS "flightClass";

    ALTER TABLE "flight_details"
      ADD COLUMN "bookingId"     TEXT     NOT NULL DEFAULT '',
      ADD COLUMN "flightNumbers" TEXT[]   NOT NULL DEFAULT ARRAY[]::TEXT[],
      ADD COLUMN "cabin"         TEXT,
      ADD COLUMN "fareBreakdown" JSONB,
      ADD COLUMN "segments"      JSONB,
      ADD COLUMN "passports"     JSONB;

    ALTER TABLE "flight_details" ALTER COLUMN "bookingId" DROP DEFAULT;

    ALTER TABLE "flight_details"
      ADD CONSTRAINT "flight_details_bookingId_key" UNIQUE ("bookingId");

    ALTER TABLE "flight_details"
      ADD CONSTRAINT "flight_details_bookingId_fkey"
      FOREIGN KEY ("bookingId") REFERENCES "bookings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- ── 5. Rebuild hotel_details ──────────────────────────────────────────
--
-- Old: (id, productId, hotelName, starRating, checkInTime, checkOutTime)
-- New: (id, bookingId, voucherRef, property, roomType, checkIn, checkOut,
--       nights, guestNames[], boardType, cancellationPolicy)

DO $$
DECLARE col_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hotel_details' AND column_name = 'bookingId'
  ) INTO col_exists;

  IF NOT col_exists THEN
    ALTER TABLE "hotel_details" DROP CONSTRAINT IF EXISTS "hotel_details_productId_fkey";
    DROP INDEX IF EXISTS "hotel_details_productId_key";

    ALTER TABLE "hotel_details"
      DROP COLUMN IF EXISTS "productId",
      DROP COLUMN IF EXISTS "hotelName",
      DROP COLUMN IF EXISTS "starRating",
      DROP COLUMN IF EXISTS "checkInTime",
      DROP COLUMN IF EXISTS "checkOutTime";

    ALTER TABLE "hotel_details"
      ADD COLUMN "bookingId"           TEXT       NOT NULL DEFAULT '',
      ADD COLUMN "voucherRef"          TEXT,
      ADD COLUMN "property"            TEXT,
      ADD COLUMN "roomType"            TEXT,
      ADD COLUMN "checkIn"             TIMESTAMP(3),
      ADD COLUMN "checkOut"            TIMESTAMP(3),
      ADD COLUMN "nights"              INTEGER,
      ADD COLUMN "guestNames"          TEXT[]     NOT NULL DEFAULT ARRAY[]::TEXT[],
      ADD COLUMN "boardType"           TEXT,
      ADD COLUMN "cancellationPolicy"  TEXT;

    ALTER TABLE "hotel_details" ALTER COLUMN "bookingId" DROP DEFAULT;

    ALTER TABLE "hotel_details"
      ADD CONSTRAINT "hotel_details_bookingId_key" UNIQUE ("bookingId");

    ALTER TABLE "hotel_details"
      ADD CONSTRAINT "hotel_details_bookingId_fkey"
      FOREIGN KEY ("bookingId") REFERENCES "bookings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- ── 6. Create bus_seat_reservations ──────────────────────────────────

CREATE TABLE IF NOT EXISTS "bus_seat_reservations" (
    "id"          TEXT        NOT NULL,
    "departureId" TEXT        NOT NULL,
    "bookingId"   TEXT        NOT NULL,
    "seatNumber"  TEXT        NOT NULL,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bus_seat_reservations_pkey" PRIMARY KEY ("id")
);

-- Unique: one seat per departure (prevents double-booking)
CREATE UNIQUE INDEX IF NOT EXISTS "bus_seat_reservations_departureId_seatNumber_key"
    ON "bus_seat_reservations"("departureId", "seatNumber");

-- FKs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bus_seat_reservations_bookingId_fkey'
  ) THEN
    ALTER TABLE "bus_seat_reservations"
      ADD CONSTRAINT "bus_seat_reservations_bookingId_fkey"
      FOREIGN KEY ("bookingId") REFERENCES "bookings"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bus_seat_reservations_departureId_fkey'
  ) THEN
    ALTER TABLE "bus_seat_reservations"
      ADD CONSTRAINT "bus_seat_reservations_departureId_fkey"
      FOREIGN KEY ("departureId") REFERENCES "departures"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
