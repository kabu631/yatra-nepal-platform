import { PrismaClient, ServiceCategory, Currency, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { topUpDepartures } from './demo-departures';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database…');

  // ── Admin user ────────────────────────────────────────────────────────────
  // Emails are stored lower-case (sign-in matches them case-insensitively).
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@yatranepal.local').trim().toLowerCase();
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

  // Production launches usually want the admin account only.
  if (process.env.SEED_SAMPLE_DATA === 'false') {
    console.log('Skipping sample suppliers, products and departures (SEED_SAMPLE_DATA=false)');
    return;
  }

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
  // Rolling dates relative to today, so a fresh database always has bookable
  // trips. Only packages with no upcoming departures are topped up; existing
  // departures and bookings are never touched.
  const { created, toppedUp } = await topUpDepartures(prisma);
  console.log(`✓ Departures (${created} added across ${toppedUp.length} packages)`);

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
