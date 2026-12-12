import bcrypt from 'bcryptjs';
import { Db } from '../db';
import { AppError } from '../errors';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

const BCRYPT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  constructor(private db: Db, private jwtSecret: string) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = input.password;

    if (!name) throw new AppError(400, 'Name is required');
    if (!EMAIL_RE.test(email)) throw new AppError(400, 'A valid email is required');
    if (typeof password !== 'string' || password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters');
    }

    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) throw new AppError(409, 'Email already registered');

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const result = this.db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')")
      .run(name, email, hash);

    return { id: Number(result.lastInsertRowid), name, email, role: 'user' };
  }
}
