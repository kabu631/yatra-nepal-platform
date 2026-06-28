import { PrismaClient, ServiceCategory, Currency, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database…');

  // ── Admin user ────────────────────────────────────────────────────────────
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@yatranepal.local';
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!seedAdminPassword) {
    throw new Error('SEED_ADMIN_PASSWORD is required when seeding the admin user');
  }
  const adminPassword = await argon2.hash(seedAdminPassword);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { password: adminPassword }, // re-hash on each seed run
    create: {
      email: adminEmail,
      fullName: 'Site Administrator',
      password: adminPassword,
      role: UserRole.ADMIN,
    },
  });
  console.log(`✓ Admin user (${adminEmail})`);

  // ── Suppliers ─────────────────────────────────────────────────────────────
  const cliffNepal = await prisma.supplier.upsert({
    where: { slug: 'cliff-nepal-adventure' },
    update: {},
    create: {
      name: 'Cliff Nepal Adventure Pvt. Ltd.',
      slug: 'cliff-nepal-adventure',
      email: 'info@cliffnepal.com',
      phone: '+977-9801234567',
      description: "Nepal's premier adventure operator — bungee, trekking, expeditions.",
      commissionPercent: 15,
    },
  });

  const pokharaParagliding = await prisma.supplier.upsert({
    where: { slug: 'pokhara-paragliding' },
    update: {},
    create: {
      name: 'Pokhara Paragliding Company',
      slug: 'pokhara-paragliding',
      email: 'fly@pokharaparagliding.com',
      phone: '+977-9807654321',
      description: 'Tandem paragliding over Phewa Lake and the Annapurna range.',
      commissionPercent: 12,
    },
  });

  const himalayanStays = await prisma.supplier.upsert({
    where: { slug: 'himalayan-stays' },
    update: {},
    create: {
      name: 'Himalayan Stays Hotels',
      slug: 'himalayan-stays',
      email: 'reservations@himalayanstays.com',
      phone: '+977-9812345678',
      description: "Boutique hotels across Nepal's key tourist destinations.",
      commissionPercent: 10,
    },
  });

  const nepalBus = await prisma.supplier.upsert({
    where: { slug: 'nepal-express-bus' },
    update: {},
    create: {
      name: 'Nepal Express Bus Lines',
      slug: 'nepal-express-bus',
      email: 'bookings@nepalexpressbus.com',
      phone: '+977-9898765432',
      description: 'Tourist-class bus services between major Nepal destinations.',
      commissionPercent: 8,
    },
  });
  console.log('✓ Suppliers (4)');

  // ── Products ──────────────────────────────────────────────────────────────
  // priceAmount is always in the smallest currency unit:
  //   NPR → paisa  (NPR 1 = 100 paisa)
  //   USD → cents  (USD 1 = 100 cents)
  const productDefs = [
    {
      slug: 'everest-base-camp-trek',
      supplierId: cliffNepal.id,
      title: 'Everest Base Camp Trek',
      category: ServiceCategory.TREKKING,
      description:
        "The classic trek to the base of the world's highest mountain through Sherpa villages and stunning Himalayan landscapes.",
      location: 'Khumbu Region, Nepal',
      durationDays: 14,
      priceAmount: 8_500_000, // NPR 85,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 12,
      highlights: ['Kala Patthar viewpoint', 'Namche Bazaar', 'Tengboche Monastery', 'Base Camp at 5,364m'],
    },
    {
      slug: 'bungee-jump-bhote-koshi',
      supplierId: cliffNepal.id,
      title: 'Bungee Jump — Bhote Koshi',
      category: ServiceCategory.ADVENTURE,
      description: '160m freefall above the Bhote Koshi river gorge — one of the highest bungee jumps in the world.',
      location: 'Bhote Koshi, Nepal',
      durationDays: 1,
      priceAmount: 850_000, // NPR 8,500
      priceCurrency: Currency.NPR,
      maxGroupSize: 20,
      highlights: ['160m freefall', 'Suspension bridge', 'River canyon views'],
      commissionPercent: 18, // overrides supplier default of 15%
    },
    {
      slug: 'annapurna-circuit',
      supplierId: cliffNepal.id,
      title: 'Annapurna Circuit Trek',
      category: ServiceCategory.TREKKING,
      description: 'Complete circuit around the Annapurna massif crossing the Thorong La pass at 5,416m.',
      location: 'Annapurna Region, Nepal',
      durationDays: 18,
      priceAmount: 9_500_000, // NPR 95,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 10,
      highlights: ['Thorong La Pass (5,416m)', 'Muktinath Temple', 'Marpha apple orchards'],
    },
    {
      slug: 'phewa-lake-paragliding',
      supplierId: pokharaParagliding.id,
      title: 'Paragliding over Phewa Lake',
      category: ServiceCategory.ADVENTURE,
      description: 'Tandem paragliding from Sarangkot hill with panoramic Annapurna views over Phewa Lake.',
      location: 'Pokhara, Nepal',
      durationDays: 1,
      priceAmount: 1_000_000, // NPR 10,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 30,
      highlights: ['Annapurna panorama', 'Phewa Lake aerial views', '30 min flight'],
    },
    {
      slug: 'sunrise-paragliding-extended',
      supplierId: pokharaParagliding.id,
      title: 'Sunrise Paragliding — Extended Flight',
      category: ServiceCategory.ADVENTURE,
      description: 'Extended early-morning tandem flight to catch sunrise over the Himalayas from altitude.',
      location: 'Pokhara, Nepal',
      durationDays: 1,
      priceAmount: 1_200_000, // NPR 12,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 20,
      highlights: ['Sunrise over Machapuchare', '45 min flight', 'Thermal riding'],
    },
    {
      slug: 'lakeside-pokhara-retreat',
      supplierId: himalayanStays.id,
      title: 'Pokhara Lakeside Retreat — 3 Nights',
      category: ServiceCategory.TOUR_PACKAGE,
      description: 'Three-night stay at our lakeside boutique hotel with breakfast, boat hire, and guided city tour included.',
      location: 'Pokhara, Nepal',
      durationDays: 3,
      priceAmount: 1_500_000, // NPR 15,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 50,
      highlights: ['Lake-view rooms', 'Boat hire included', 'Breakfast daily', 'City tour'],
    },
    {
      slug: 'kathmandu-cultural-heritage-tour',
      supplierId: cliffNepal.id,
      title: 'Kathmandu Cultural Heritage Tour',
      category: ServiceCategory.SPIRITUAL_CULTURAL,
      description:
        "Guided exploration of Kathmandu Valley's four UNESCO World Heritage Sites — Pashupatinath, Boudhanath, Swayambhunath, and Bhaktapur.",
      location: 'Kathmandu Valley, Nepal',
      durationDays: 3,
      priceAmount: 2_500_000, // NPR 25,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 15,
      highlights: ['Pashupatinath Temple', 'Boudhanath Stupa', 'Bhaktapur Durbar Square', 'Swayambhunath'],
    },
    {
      slug: 'kathmandu-pokhara-tourist-bus',
      supplierId: nepalBus.id,
      title: 'Kathmandu → Pokhara Tourist Bus',
      category: ServiceCategory.TOUR_TRAVEL,
      description: 'Comfortable AC tourist-class bus between Kathmandu and Pokhara via the scenic Prithvi Highway.',
      location: 'Kathmandu to Pokhara',
      durationDays: 1,
      priceAmount: 80_000, // NPR 800
      priceCurrency: Currency.NPR,
      maxGroupSize: 40,
      highlights: ['AC bus', 'Prithvi Highway scenic route', 'Hotel pickups available'],
      commissionPercent: 10, // overrides supplier default of 8%
    },
    {
      slug: 'manaslu-expedition',
      supplierId: cliffNepal.id,
      title: "Manaslu Expedition (8,163m)",
      category: ServiceCategory.EXPEDITION,
      description:
        "Fully supported summit expedition on Manaslu, the world's 8th highest peak. All permits, base camp logistics, high camps, and Sherpa support included.",
      location: 'Manaslu Region, Nepal',
      durationDays: 28,
      priceAmount: 46_550_000, // NPR 465,500 in paisa (USD 3,500 at the seed snapshot rate)
      priceCurrency: Currency.NPR,
      foreignPriceAmount: 350_000, // USD 3,500 in cents
      maxGroupSize: 6,
      highlights: ['8,163m summit attempt', 'All permits included', 'Experienced Sherpa team', 'Satellite communication'],
      commissionPercent: 12, // overrides supplier default of 15%
    },
    {
      slug: 'chitwan-jungle-safari',
      supplierId: cliffNepal.id,
      title: 'Chitwan Jungle Safari — 4 Days',
      category: ServiceCategory.TOUR_TRAVEL,
      description:
        "Wildlife safari in Chitwan National Park — jeep safaris, canoe trips, and elephant encounters in one-horned rhino and Royal Bengal Tiger territory.",
      location: 'Chitwan National Park, Nepal',
      durationDays: 4,
      priceAmount: 4_500_000, // NPR 45,000
      priceCurrency: Currency.NPR,
      maxGroupSize: 16,
      highlights: ['One-horned rhino spotting', 'Tiger territory jeep safari', 'Canoe trip on Rapti River'],
    },
    {
      slug: 'hotel-himalayan-oasis-booking',
      supplierId: himalayanStays.id,
      title: 'Hotel Himalayan Oasis Stay',
      category: ServiceCategory.HOTEL,
      description: 'Boutique lakeside hotel booking in Pokhara.',
      location: 'Pokhara, Nepal',
      durationDays: 1,
      priceAmount: 800_000, // NPR 8,000 per night
      priceCurrency: Currency.NPR,
      maxGroupSize: 10,
      highlights: ['Lake view', 'Complimentary Breakfast', 'Swimming pool access'],
    },
    {
      slug: 'kathmandu-pokhara-bus-express',
      supplierId: nepalBus.id,
      title: 'Kathmandu → Pokhara Bus Service',
      category: ServiceCategory.BUS,
      description: 'Premium air-conditioned tourist bus service between Kathmandu and Pokhara.',
      location: 'Kathmandu to Pokhara',
      durationDays: 1,
      priceAmount: 150_000, // NPR 1,500 per seat
      priceCurrency: Currency.NPR,
      maxGroupSize: 30,
      highlights: ['AC', 'Reclining VIP seats', 'Water bottle included'],
    },
    {
      slug: 'kathmandu-pokhara-flight-yeti',
      supplierId: pokharaParagliding.id,
      title: 'Kathmandu → Pokhara Flight (Yeti Airlines)',
      category: ServiceCategory.FLIGHT,
      description: 'Quick 25-minute domestic flight between Kathmandu and Pokhara.',
      location: 'Kathmandu to Pokhara',
      durationDays: 1,
      priceAmount: 650_000, // NPR 6,500
      priceCurrency: Currency.NPR,
      maxGroupSize: 30,
      highlights: ['25 min flight', 'Scenic mountain views', 'Yeti Airlines'],
    },
    {
      slug: 'kathmandu-doha-flight-qatar',
      supplierId: pokharaParagliding.id,
      title: 'Kathmandu → Doha Flight (Qatar Airways)',
      category: ServiceCategory.FLIGHT,
      description: 'Direct international flight from Kathmandu to Doha.',
      location: 'Kathmandu to Doha (DOH)',
      durationDays: 1,
      priceAmount: 9_975_000, // NPR 99,750 in paisa (USD 750 at the seed snapshot rate)
      priceCurrency: Currency.NPR,
      foreignPriceAmount: 75_000, // USD 750 in cents
      maxGroupSize: 150,
      highlights: ['Direct flight', 'In-flight entertainment', '5-star airline service'],
    },
  ] as const;

  for (const p of productDefs) {
    await prisma.tourPackage.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        supplierId: p.supplierId,
        title: p.title,
        slug: p.slug,
        category: p.category,
        description: p.description,
        location: p.location,
        durationDays: p.durationDays,
        priceAmount: p.priceAmount,
        priceCurrency: p.priceCurrency,
        foreignPriceAmount: 'foreignPriceAmount' in p
          ? (p as { foreignPriceAmount: number }).foreignPriceAmount
          : Math.round(p.priceAmount / 133),
        maxGroupSize: p.maxGroupSize,
        images: [],
        highlights: [...p.highlights],
        commissionPercent: 'commissionPercent' in p ? (p as { commissionPercent: number }).commissionPercent : null,
      },
    });
  }
  console.log(`✓ Products (${productDefs.length})`);

  // ── Departures ────────────────────────────────────────────────────────────
  // Idempotent: skips a package if it already has departures.
  const departureDefs: Array<{
    packageSlug: string;
    runs: Array<{
      startDate: Date;
      endDate: Date;
      totalSlots: number;
      bookedSlots: number;
      priceAmount?: number;
    }>;
  }> = [
    {
      packageSlug: 'everest-base-camp-trek',
      runs: [
        { startDate: new Date('2026-09-01'), endDate: new Date('2026-09-14'), totalSlots: 12, bookedSlots: 10 }, // nearly full
        { startDate: new Date('2026-10-01'), endDate: new Date('2026-10-14'), totalSlots: 12, bookedSlots: 4 },
        { startDate: new Date('2026-11-01'), endDate: new Date('2026-11-14'), totalSlots: 12, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'bungee-jump-bhote-koshi',
      runs: [
        { startDate: new Date('2026-07-01'), endDate: new Date('2026-07-01'), totalSlots: 20, bookedSlots: 18 }, // nearly full
        { startDate: new Date('2026-07-15'), endDate: new Date('2026-07-15'), totalSlots: 20, bookedSlots: 5 },
        { startDate: new Date('2026-08-01'), endDate: new Date('2026-08-01'), totalSlots: 20, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'annapurna-circuit',
      runs: [
        { startDate: new Date('2026-09-15'), endDate: new Date('2026-10-02'), totalSlots: 10, bookedSlots: 9 }, // nearly full
        { startDate: new Date('2026-10-15'), endDate: new Date('2026-11-01'), totalSlots: 10, bookedSlots: 3 },
      ],
    },
    {
      packageSlug: 'phewa-lake-paragliding',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-10'), totalSlots: 30, bookedSlots: 28 }, // nearly full
        { startDate: new Date('2026-07-20'), endDate: new Date('2026-07-20'), totalSlots: 30, bookedSlots: 10 },
        { startDate: new Date('2026-08-05'), endDate: new Date('2026-08-05'), totalSlots: 30, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'sunrise-paragliding-extended',
      runs: [
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-12'), totalSlots: 20, bookedSlots: 19 }, // 1 slot left!
        { startDate: new Date('2026-07-22'), endDate: new Date('2026-07-22'), totalSlots: 20, bookedSlots: 8 },
      ],
    },
    {
      packageSlug: 'lakeside-pokhara-retreat',
      runs: [
        { startDate: new Date('2026-08-01'), endDate: new Date('2026-08-03'), totalSlots: 50, bookedSlots: 47 }, // nearly full
        { startDate: new Date('2026-08-15'), endDate: new Date('2026-08-17'), totalSlots: 50, bookedSlots: 20 },
        { startDate: new Date('2026-09-01'), endDate: new Date('2026-09-03'), totalSlots: 50, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'kathmandu-cultural-heritage-tour',
      runs: [
        { startDate: new Date('2026-07-20'), endDate: new Date('2026-07-22'), totalSlots: 15, bookedSlots: 14 }, // nearly full
        { startDate: new Date('2026-08-10'), endDate: new Date('2026-08-12'), totalSlots: 15, bookedSlots: 6 },
        { startDate: new Date('2026-09-05'), endDate: new Date('2026-09-07'), totalSlots: 15, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'kathmandu-pokhara-tourist-bus',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-10'), totalSlots: 40, bookedSlots: 38 }, // nearly full
        { startDate: new Date('2026-07-11'), endDate: new Date('2026-07-11'), totalSlots: 40, bookedSlots: 15 },
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-12'), totalSlots: 40, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'manaslu-expedition',
      runs: [
        { startDate: new Date('2026-09-20'), endDate: new Date('2026-10-17'), totalSlots: 6, bookedSlots: 5 }, // 1 slot left!
        { startDate: new Date('2027-03-15'), endDate: new Date('2027-04-11'), totalSlots: 6, bookedSlots: 1 },
      ],
    },
    {
      packageSlug: 'chitwan-jungle-safari',
      runs: [
        { startDate: new Date('2026-07-25'), endDate: new Date('2026-07-28'), totalSlots: 16, bookedSlots: 15 }, // nearly full
        { startDate: new Date('2026-08-20'), endDate: new Date('2026-08-23'), totalSlots: 16, bookedSlots: 7 },
        { startDate: new Date('2026-09-10'), endDate: new Date('2026-09-13'), totalSlots: 16, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'hotel-himalayan-oasis-booking',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-11'), totalSlots: 10, bookedSlots: 2 },
        { startDate: new Date('2026-07-11'), endDate: new Date('2026-07-12'), totalSlots: 10, bookedSlots: 0 },
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-13'), totalSlots: 10, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'kathmandu-pokhara-bus-express',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-10'), totalSlots: 30, bookedSlots: 5 },
        { startDate: new Date('2026-07-11'), endDate: new Date('2026-07-11'), totalSlots: 30, bookedSlots: 0 },
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-12'), totalSlots: 30, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'kathmandu-pokhara-flight-yeti',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-10'), totalSlots: 30, bookedSlots: 5 },
        { startDate: new Date('2026-07-11'), endDate: new Date('2026-07-11'), totalSlots: 30, bookedSlots: 0 },
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-12'), totalSlots: 30, bookedSlots: 0 },
      ],
    },
    {
      packageSlug: 'kathmandu-doha-flight-qatar',
      runs: [
        { startDate: new Date('2026-07-10'), endDate: new Date('2026-07-10'), totalSlots: 150, bookedSlots: 20 },
        { startDate: new Date('2026-07-11'), endDate: new Date('2026-07-11'), totalSlots: 150, bookedSlots: 0 },
        { startDate: new Date('2026-07-12'), endDate: new Date('2026-07-12'), totalSlots: 150, bookedSlots: 0 },
      ],
    },
  ];

  let departureCount = 0;
  for (const ds of departureDefs) {
    const pkg = await prisma.tourPackage.findUnique({ where: { slug: ds.packageSlug } });
    if (!pkg) continue;
    const existing = await prisma.departure.count({ where: { packageId: pkg.id } });
    if (existing > 0) continue; // already seeded for this package
    await prisma.departure.createMany({
      data: ds.runs.map((r) => ({
        packageId: pkg.id,
        startDate: r.startDate,
        endDate: r.endDate,
        totalSlots: r.totalSlots,
        bookedSlots: r.bookedSlots,
        priceAmount: r.priceAmount ?? null,
        priceCurrency: Currency.NPR,
      })),
    });
    departureCount += ds.runs.length;
  }
  console.log(`✓ Departures (${departureCount} across 10 packages)`);

  console.log('\nSeed complete ✓');
  console.log('─────────────────────────────────────────────');
  console.log(`Admin login:  ${adminEmail}`);
  console.log('Inspect data: npx prisma studio');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
