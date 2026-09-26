import { Currency, PrismaClient, ServiceCategory } from '@prisma/client';

const DAY_MS = 24 * 60 * 60 * 1000;

interface Run {
  startInDays: number;
  totalSlots: number;
  bookedSlots: number;
}

/**
 * Sample-catalogue schedules, relative to the day they are created so a demo
 * database always has bookable trips: a nearly-full run soon, emptier ones later.
 */
const SCHEDULES: Record<string, Run[]> = {
  'everest-base-camp-trek': [
    { startInDays: 12, totalSlots: 12, bookedSlots: 10 },
    { startInDays: 40, totalSlots: 12, bookedSlots: 4 },
    { startInDays: 70, totalSlots: 12, bookedSlots: 0 },
  ],
  'bungee-jump-bhote-koshi': [
    { startInDays: 5, totalSlots: 20, bookedSlots: 18 },
    { startInDays: 19, totalSlots: 20, bookedSlots: 5 },
    { startInDays: 36, totalSlots: 20, bookedSlots: 0 },
  ],
  'annapurna-circuit': [
    { startInDays: 21, totalSlots: 10, bookedSlots: 9 },
    { startInDays: 51, totalSlots: 10, bookedSlots: 3 },
  ],
  'phewa-lake-paragliding': [
    { startInDays: 3, totalSlots: 30, bookedSlots: 28 },
    { startInDays: 13, totalSlots: 30, bookedSlots: 10 },
    { startInDays: 29, totalSlots: 30, bookedSlots: 0 },
  ],
  'sunrise-paragliding-extended': [
    { startInDays: 4, totalSlots: 20, bookedSlots: 19 },
    { startInDays: 14, totalSlots: 20, bookedSlots: 8 },
  ],
  'lakeside-pokhara-retreat': [
    { startInDays: 9, totalSlots: 50, bookedSlots: 47 },
    { startInDays: 23, totalSlots: 50, bookedSlots: 20 },
    { startInDays: 40, totalSlots: 50, bookedSlots: 0 },
  ],
  'kathmandu-cultural-heritage-tour': [
    { startInDays: 7, totalSlots: 15, bookedSlots: 14 },
    { startInDays: 28, totalSlots: 15, bookedSlots: 6 },
    { startInDays: 54, totalSlots: 15, bookedSlots: 0 },
  ],
  'kathmandu-pokhara-tourist-bus': [
    { startInDays: 2, totalSlots: 40, bookedSlots: 38 },
    { startInDays: 3, totalSlots: 40, bookedSlots: 15 },
    { startInDays: 4, totalSlots: 40, bookedSlots: 0 },
  ],
  'manaslu-expedition': [
    { startInDays: 30, totalSlots: 6, bookedSlots: 5 },
    { startInDays: 170, totalSlots: 6, bookedSlots: 1 },
  ],
  'chitwan-jungle-safari': [
    { startInDays: 8, totalSlots: 16, bookedSlots: 15 },
    { startInDays: 34, totalSlots: 16, bookedSlots: 7 },
    { startInDays: 55, totalSlots: 16, bookedSlots: 0 },
  ],
  'hotel-himalayan-oasis-booking': [
    { startInDays: 2, totalSlots: 10, bookedSlots: 2 },
    { startInDays: 3, totalSlots: 10, bookedSlots: 0 },
    { startInDays: 4, totalSlots: 10, bookedSlots: 0 },
  ],
  'kathmandu-pokhara-bus-express': [
    { startInDays: 2, totalSlots: 30, bookedSlots: 5 },
    { startInDays: 3, totalSlots: 30, bookedSlots: 0 },
    { startInDays: 4, totalSlots: 30, bookedSlots: 0 },
  ],
  'kathmandu-pokhara-flight-yeti': [
    { startInDays: 2, totalSlots: 30, bookedSlots: 5 },
    { startInDays: 3, totalSlots: 30, bookedSlots: 0 },
    { startInDays: 4, totalSlots: 30, bookedSlots: 0 },
  ],
  'kathmandu-doha-flight-qatar': [
    { startInDays: 2, totalSlots: 150, bookedSlots: 20 },
    { startInDays: 3, totalSlots: 150, bookedSlots: 0 },
    { startInDays: 4, totalSlots: 150, bookedSlots: 0 },
  ],
};

function defaultRuns(maxGroupSize: number): Run[] {
  const slots = Math.max(1, maxGroupSize);
  return [
    { startInDays: 7, totalSlots: slots, bookedSlots: 0 },
    { startInDays: 21, totalSlots: slots, bookedSlots: 0 },
    { startInDays: 42, totalSlots: slots, bookedSlots: 0 },
  ];
}

/** Days between a departure's start and end, following how each category uses durationDays. */
function lengthInDays(category: ServiceCategory, durationDays: number): number {
  if (category === ServiceCategory.FLIGHT || category === ServiceCategory.BUS) return 0; // durationDays = hours
  if (category === ServiceCategory.HOTEL) return Math.max(1, durationDays); // durationDays = minimum nights
  return Math.max(0, durationDays - 1); // inclusive days
}

/**
 * Adds future departures to packages that have none upcoming. Existing
 * departures and their bookings are never modified, so it is safe to re-run.
 *
 * By default only the sample-catalogue packages are considered; pass
 * `allActive` to also schedule any other active package (generic, empty runs).
 */
export async function topUpDepartures(prisma: PrismaClient, opts: { allActive?: boolean } = {}) {
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const at = (days: number) => new Date(today.getTime() + days * DAY_MS);

  const packages = await prisma.tourPackage.findMany({
    where: opts.allActive ? { isActive: true } : { isActive: true, slug: { in: Object.keys(SCHEDULES) } },
    select: { id: true, slug: true, category: true, durationDays: true, maxGroupSize: true },
  });

  const toppedUp: string[] = [];
  let created = 0;
  for (const pkg of packages) {
    const upcoming = await prisma.departure.count({
      where: { packageId: pkg.id, isActive: true, startDate: { gt: new Date() } },
    });
    if (upcoming > 0) continue;

    const runs = SCHEDULES[pkg.slug] ?? defaultRuns(pkg.maxGroupSize);
    const length = lengthInDays(pkg.category, pkg.durationDays);
    await prisma.departure.createMany({
      data: runs.map((r) => ({
        packageId: pkg.id,
        startDate: at(r.startInDays),
        endDate: at(r.startInDays + length),
        totalSlots: r.totalSlots,
        bookedSlots: Math.min(r.bookedSlots, r.totalSlots),
        priceCurrency: Currency.NPR,
      })),
    });
    created += runs.length;
    toppedUp.push(pkg.slug);
  }
  return { created, toppedUp };
}
