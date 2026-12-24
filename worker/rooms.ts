import { Hono } from 'hono';
import { setSignedCookie } from 'hono/cookie';
import type { Env } from './env';
import { Ctx, cookieOptions, readSession } from './session';

export const rooms = new Hono<{ Bindings: Env }>();

async function hash(code: string, password: string) {
  const data = new TextEncoder().encode(`${code}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const allow = (c: Ctx, code: string, value: string) =>
  setSignedCookie(
    c,
    `room_${code}`,
    value,
    c.env.SESSION_SECRET,
    cookieOptions(c, 86400),
  );

rooms.use(async (c, next) => {
  if (!(await readSession(c))) {
    return c.json({ error: 'Обновите страницу' }, 401);
  }
  await next();
});

rooms.post('/', async (c) => {
  const { password } = await c.req.json<{ password?: string }>();
  const code = crypto.randomUUID().slice(0, 6).toUpperCase();
  const h = password ? await hash(code, password) : null;
  await c.env.DB.prepare(
    'INSERT INTO rooms (code, game, password_hash) VALUES (?, ?, ?)',
  )
    .bind(code, 'shelter', h)
    .run();
  if (h) await allow(c, code, h);
  return c.json({ code });
});

rooms.post('/join', async (c) => {
  const body = await c.req.json<{ code?: string; password?: string }>();
  const code = (body.code ?? '').replace('#', '').trim().toUpperCase();
  const room = await c.env.DB.prepare(
    'SELECT password_hash FROM rooms WHERE code = ?',
  )
    .bind(code)
    .first<{ password_hash: string | null }>();
  if (!room) return c.json({ error: 'Комната не найдена' }, 404);

  if (room.password_hash) {
    if (!body.password) return c.json({ needPassword: true });
    if ((await hash(code, body.password)) !== room.password_hash) {
      return c.json({ error: 'Неверный пароль' }, 403);
    }
    await allow(c, code, room.password_hash);
  }
  return c.json({ code });
});