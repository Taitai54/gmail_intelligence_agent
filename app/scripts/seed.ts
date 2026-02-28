import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Minimal seed script for Gmail Intelligence Agent.
 * Run with: yarn prisma db seed (or npx prisma db seed)
 * Add your own seed data here if needed (e.g. test users, default config).
 */
async function main() {
  // No-op: database can be used without seed data.
  // Example: await prisma.user.create({ data: { email: 'test@example.com', name: 'Test' } });
  console.log('Seed completed (no data added).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
