import { PrismaClient } from '@prisma/client';
import { topUpDepartures } from './demo-departures';

/**
 * npm run db:demo-departures [-- --all]
 *
 * Gives sample packages fresh future departures once their dates have passed.
 * Unlike `prisma db seed`, it touches nothing else (the seed also resets the
 * admin password). --all also schedules any other active package.
 */
async function main() {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to add demo departures in production (pass --force to override).');
  }
  const prisma = new PrismaClient();
  try {
    const { created, toppedUp } = await topUpDepartures(prisma, { allActive: process.argv.includes('--all') });
    console.log(created ? `Added ${created} departures to: ${toppedUp.join(', ')}` : 'Every package already has upcoming departures.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
