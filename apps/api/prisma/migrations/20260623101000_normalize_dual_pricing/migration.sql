-- Keep local/Nepali prices in NPR and persist the corresponding USD snapshot.
-- The application must never perform an implicit currency conversion while
-- creating a booking or payment.
UPDATE "tour_packages"
SET
  "foreignPriceAmount" = "priceAmount",
  "priceAmount" = "priceAmount" * 133,
  "priceCurrency" = 'NPR'
WHERE "priceCurrency" = 'USD'
  AND "foreignPriceAmount" IS NULL;

UPDATE "tour_packages"
SET "foreignPriceAmount" = ROUND("priceAmount"::numeric / 133)::integer
WHERE "priceCurrency" = 'NPR'
  AND "foreignPriceAmount" IS NULL;

-- Only one live payment attempt may exist for a booking. Failed/refunded
-- attempts remain available for audit while allowing a customer to retry.
CREATE UNIQUE INDEX "payments_one_live_attempt_per_booking"
ON "payments" ("bookingId")
WHERE "bookingId" IS NOT NULL
  AND "status" IN ('PENDING', 'PROCESSING', 'PAID');
