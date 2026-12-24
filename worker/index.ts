import { Hono } from 'hono';
import { getSignedCookie } from 'hono/cookie';
import { auth } from './auth';
import type { Env } from './env';
import { rooms } from './rooms';
import { currentUser, readSession, startSession, toMe } from './session';
// Если добавляли бота, раскомментируйте эту строку и app.route ниже
// import { bot } from './bot';
export { ChatRoom } from './chat-room';

const app = new Hono<{ Bindings: Env }>().basePath('/api');
app.route('/auth', auth);
app.route('/rooms', rooms);
// app.route('/discord', bot);

app.get('/me', async (c) => c.json({ user: await currentUser(c) }));

app.put('/me/nick', async (c) => {
  const s = await readSession(c);
  if (!s) return c.json({ error: 'Сначала войдите' }, 401);

  const body = await c.req
    .json<{ nick?: unknown }>()
    .catch(() => ({ nick: undefined }));
  const nick = typeof body.nick === 'string' ? body.nick.trim() : null;
  if (nick === null || (nick && (nick.length < 2 || nick.length > 24))) {
    return c.json({ error: 'Ник: от 2 до 24 символов' }, 400);
  }

  if (s.kind === 'discord') {
    await c.env.DB.prepare('UPDATE users SET nickname = ? WHERE id = ?')
      .bind(nick || null, s.id)
      .run();
  } else {
    s.nick = nick || undefined;
    await startSession(c, s);
  }
  return c.json({ user: await toMe(c, s) });
});

app.get('/chat/:room', async (c) => {
  if (c.req.header('Upgrade') !== 'websocket') {
    return c.text('Нужен WebSocket', 426);
  }
  if (c.req.header('Origin') !== new URL(c.env.APP_URL).origin) {
    return c.text('Forbidden', 403);
  }
  const me = await currentUser(c);
  if (!me) return c.text('Unauthorized', 401);

  const code = c.req.param('room').toUpperCase();
  const room = await c.env.DB.prepare(
    'SELECT password_hash FROM rooms WHERE code = ?',
  )
    .bind(code)
    .first<{ password_hash: string | null }>();
  if (!room) return c.text('Not found', 404);
  if (room.password_hash) {
    const secret = c.env.SESSION_SECRET;
    const pass = await getSignedCookie(c, secret, `room_${code}`);
    if (pass !== room.password_hash) return c.text('Forbidden', 403);
  }

  const headers = new Headers(c.req.raw.headers);
  headers.set('X-User-Name', encodeURIComponent(me.name));
  headers.set('X-User-Kind', me.kind);
  const stub = c.env.CHAT.get(c.env.CHAT.idFromName(code));
  return stub.fetch(new Request(c.req.raw, { headers }));
});

export default app;