-- Add permit fee per day to tour packages (optional — null means no permit required)
ALTER TABLE "tour_packages" ADD COLUMN "permitFeePerDayAmount" INTEGER;

-- Add permit fee snapshot fields to bookings (default 0 — fully backwards-compatible)
ALTER TABLE "bookings" ADD COLUMN "permitFeeAmount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "bookings" ADD COLUMN "permitFeeDays" INTEGER NOT NULL DEFAULT 0;
