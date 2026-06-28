CREATE TABLE "itinerary_days" (
    "id"            TEXT NOT NULL,
    "packageId"     TEXT NOT NULL,
    "dayNumber"     INTEGER NOT NULL,
    "title"         TEXT NOT NULL,
    "description"   TEXT NOT NULL,
    "meals"         TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "accommodation" TEXT,
    "distance"      TEXT,
    "elevation"     TEXT,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,

    CONSTRAINT "itinerary_days_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "itinerary_days_packageId_dayNumber_key"
    ON "itinerary_days"("packageId", "dayNumber");

CREATE INDEX "itinerary_days_packageId_idx"
    ON "itinerary_days"("packageId");

ALTER TABLE "itinerary_days"
    ADD CONSTRAINT "itinerary_days_packageId_fkey"
    FOREIGN KEY ("packageId")
    REFERENCES "tour_packages"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
