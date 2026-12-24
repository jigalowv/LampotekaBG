import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import type { Env } from './env';

export type Ctx = Context<{ Bindings: Env }>;
export type Session = { kind: 'discord' | 'guest'; id: string; nick?: string };
export type Me = { kind: Session['kind']; id: string; name: string; nickname: string | null; discordName: string | null };

const MONTH = 60 * 60 * 24 * 30;
export const cookieOptions = (c: Ctx, maxAge: number) => ({
  httpOnly: true, sameSite: 'Lax' as const, path: '/', maxAge,
  secure: c.env.APP_URL.startsWith('https'),
});

export async function startSession(c: Ctx, s: Session) {
  const exp = Math.floor(Date.now() / 1000) + MONTH;
  setCookie(c, 'session', await sign({ ...s, exp }, c.env.SESSION_SECRET, 'HS256'), cookieOptions(c, MONTH));
}

export async function readSession(c: Ctx): Promise<Session | null> {
  const token = getCookie(c, 'session');
  if (!token) return null;
  try {
    return (await verify(token, c.env.SESSION_SECRET, 'HS256')) as unknown as Session;
  } catch {
    return null;
  }
}

export async function toMe(c: Ctx, s: Session): Promise<Me | null> {
  if (s.kind === 'guest') {
    const name = s.nick || `Гость-${s.id.slice(0, 4)}`;
    return { kind: 'guest', id: s.id, name, nickname: s.nick ?? null, discordName: null };
  }
  const u = await c.env.DB.prepare('SELECT username, nickname FROM users WHERE id = ?')
    .bind(s.id).first<{ username: string; nickname: string | null }>();
  return u && { kind: 'discord', id: s.id, name: u.nickname || u.username, nickname: u.nickname, discordName: u.username };
}

export const currentUser = async (c: Ctx) => {
  const s = await readSession(c);
  return s ? toMe(c, s) : null;
};
