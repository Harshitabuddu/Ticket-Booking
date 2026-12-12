import { createApp } from './app';
import { createDb } from './db';
import { AuthService } from './services/authService';

const PORT = process.env.PORT ?? 3000;
const DB_FILE = process.env.DB_FILE ?? 'ticket-booking.db';
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';

async function main() {
  const db = createDb(DB_FILE);

  // Admins can't self-register, so create one from environment variables on startup.
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await new AuthService(db, JWT_SECRET).ensureAdmin({
      name: 'Admin',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
  }

  createApp({ db, jwtSecret: JWT_SECRET }).listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

main();
