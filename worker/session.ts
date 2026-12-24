import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import type { Env } from './env';

export type Ctx = Context<{ Bindings: Env }>;
export type Session = {
  kind: 'discord' | 'guest';
  id: string;
  nick?: string;
};
export type Me = {
  kind: Session['kind'];
  id: string;
  name: string;
  nickname: string | null;
  discordName: string | null;
  handle: string | null;
};
type UserRow = {
  username: string;
  nickname: string | null;
  handle: string | null;
};

const MONTH = 60 * 60 * 24 * 30;

export const cookieOptions = (c: Ctx, maxAge: number) => ({
  httpOnly: true,
  sameSite: 'Lax' as const,
  path: '/',
  maxAge,
  secure: c.env.APP_URL.startsWith('https'),
});

export async function startSession(c: Ctx, s: Session) {
  const exp = Math.floor(Date.now() / 1000) + MONTH;
  const token = await sign({ ...s, exp }, c.env.SESSION_SECRET, 'HS256');
  setCookie(c, 'session', token, cookieOptions(c, MONTH));
}

export async function readSession(c: Ctx): Promise<Session | null> {
  const token = getCookie(c, 'session');
  if (!token) return null;
  try {
    const data = await verify(token, c.env.SESSION_SECRET, 'HS256');
    return data as unknown as Session;
  } catch {
    return null;
  }
}

export async function toMe(c: Ctx, s: Session): Promise<Me | null> {
  if (s.kind === 'guest') {
    return {
      kind: 'guest',
      id: s.id,
      name: s.nick || `Гость-${s.id.slice(0, 4)}`,
      nickname: s.nick ?? null,
      discordName: null,
      handle: null,
    };
  }
  const u = await c.env.DB.prepare(
    'SELECT username, nickname, handle FROM users WHERE id = ?',
  )
    .bind(s.id)
    .first<UserRow>();
  if (!u) return null;
  return {
    kind: 'discord',
    id: s.id,
    name: u.nickname || u.username,
    nickname: u.nickname,
    discordName: u.username,
    handle: u.handle,
  };
}

export async function currentUser(c: Ctx) {
  const s = await readSession(c);
  return s ? toMe(c, s) : null;
}