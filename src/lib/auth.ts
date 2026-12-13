import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import db from './db';

/** Read lazily so `next build` works without the variable; fail loudly at request time instead. */
function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return secret;
}

/** Public demo account: can log in and browse, but cannot change the itinerary. */
export const DEMO_USERNAME = 'demo';
export const DEMO_READONLY_MESSAGE = '展示帳號僅供瀏覽，無法修改行程';

export function isDemoUser(user: { username: string } | null): boolean {
  return user?.username === DEMO_USERNAME;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: { userId: string; username: string }): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; username: string } | null {
  try {
    return jwt.verify(token, jwtSecret()) as { userId: string; username: string };
  } catch (error) {
    return null;
  }
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload) return null;

    const user = await db.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, username: true, avatar: true, themeColor: true },
    });
    return user;
  } catch (e) {
    return null;
  }
}
