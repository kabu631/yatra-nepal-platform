-- Add foreignPriceAmount to tour_packages (USD cents for non-Nepali visitors)
ALTER TABLE "tour_packages" ADD COLUMN "foreignPriceAmount" INTEGER;

-- Add foreignPriceAmount to departures (overrides package value when set)
ALTER TABLE "departures" ADD COLUMN "foreignPriceAmount" INTEGER;
