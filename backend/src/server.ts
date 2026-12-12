import { createApp } from './app';
import { createDb } from './db';

const PORT = process.env.PORT ?? 3000;
const DB_FILE = process.env.DB_FILE ?? 'ticket-booking.db';
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';

createApp({ db: createDb(DB_FILE), jwtSecret: JWT_SECRET }).listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
