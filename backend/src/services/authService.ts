import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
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

export interface LoginResult {
  token: string;
  user: PublicUser;
}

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

    return this.insertUser(name, email, password, 'user');
  }
  async login(emailInput: string, password: string): Promise<LoginResult> {
    const email = typeof emailInput === 'string' ? emailInput.trim().toLowerCase() : '';
    const row = this.db
      .prepare('SELECT id, name, email, role, password_hash FROM users WHERE email = ?')
      .get(email) as (PublicUser & { password_hash: string }) | undefined;

    // Same error for "no such user" and "wrong password" so attackers can't probe which emails exist.
    const ok = row && typeof password === 'string' && (await bcrypt.compare(password, row.password_hash));
    if (!row || !ok) throw new AppError(401, 'Invalid email or password');

    const user: PublicUser = { id: row.id, name: row.name, email: row.email, role: row.role };
    const token = jwt.sign({ role: user.role }, this.jwtSecret, { subject: String(user.id), expiresIn: '8h' });
    return { token, user };
  }

  async ensureAdmin(input: RegisterInput): Promise<void> {
    const email = input.email.trim().toLowerCase();
    if (this.db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return;
    await this.insertUser(input.name.trim(), email, input.password, 'admin');
  }

  private async insertUser(name: string, email: string, password: string, role: PublicUser['role']): Promise<PublicUser> {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, hash, role);
    return { id: Number(result.lastInsertRowid), name, email, role };
  }

  getUser(id: number): PublicUser {
    const user = this.db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id) as PublicUser | undefined;
    if (!user) throw new AppError(401, 'User no longer exists');
    return user;
  }
}
