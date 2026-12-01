import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../generated/prisma/client.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^.+@(ifal\.edu\.br|aluno\.ifal\.edu\.br)$/.test(email)) {
  console.error('Usage: npm run db:promote-admin -- institutional-email');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL must be configured in backend/.env');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!existingUser) {
    console.error('Account not found. Sign in once with Google using this same account, then retry.');
    process.exitCode = 1;
  } else {
    const user = await prisma.user.update({
      where: { id: existingUser.id },
      data: { role: UserRole.ADMIN },
      select: { role: true },
    });
    console.log('Administrator role granted.');
  }
} catch {
  console.error('Could not reach or update the database. Check that PostgreSQL is running and migrations are applied.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
