-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'FIXED');

-- CreateTable
CREATE TABLE "promo_codes" (
    "id"                TEXT NOT NULL,
    "code"              TEXT NOT NULL,
    "description"       TEXT,
    "discountType"      "DiscountType" NOT NULL,
    "discountValue"     INTEGER NOT NULL,
    "minBookingAmount"  INTEGER,
    "maxUses"           INTEGER,
    "usedCount"         INTEGER NOT NULL DEFAULT 0,
    "isActive"          BOOLEAN NOT NULL DEFAULT true,
    "expiresAt"         TIMESTAMP(3),
    "createdAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"         TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "promo_codes_code_key" ON "promo_codes"("code");

-- CreateIndex
CREATE INDEX "promo_codes_code_idx" ON "promo_codes"("code");

-- Add promo columns to bookings
ALTER TABLE "bookings"
    ADD COLUMN "promoCodeId"   TEXT,
    ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE "bookings"
    ADD CONSTRAINT "bookings_promoCodeId_fkey"
    FOREIGN KEY ("promoCodeId") REFERENCES "promo_codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
