import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Env } from './env';
import { cookieOptions, startSession } from './session';

export const auth = new Hono<{ Bindings: Env }>();

const API = 'https://discord.com/api';
const redirectUri = (env: Env) =>
  `${env.APP_URL}/api/auth/discord/callback`;

auth.get('/discord', (c) => {
  const state = crypto.randomUUID();
  setCookie(c, 'oauth_state', state, cookieOptions(c, 600));
  const query = new URLSearchParams({
    client_id: c.env.DISCORD_CLIENT_ID,
    redirect_uri: redirectUri(c.env),
    response_type: 'code',
    scope: 'identify',
    state,
  });
  return c.redirect(`https://discord.com/oauth2/authorize?${query}`);
});

auth.get('/discord/callback', async (c) => {
  const { code, state } = c.req.query();
  const saved = getCookie(c, 'oauth_state');
  deleteCookie(c, 'oauth_state', { path: '/' });
  if (!code || !state || state !== saved) return c.redirect('/');

  const tokenRes = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: c.env.DISCORD_CLIENT_ID,
      client_secret: c.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(c.env),
    }),
  });
  if (!tokenRes.ok) return c.redirect('/');
  const token = await tokenRes.json<{ access_token: string }>();

  const userRes = await fetch(`${API}/users/@me`, {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!userRes.ok) return c.redirect('/');
  const u = await userRes.json<{
    id: string;
    username: string;
    global_name: string | null;
    avatar: string | null;
  }>();

  await c.env.DB.prepare(
    `INSERT INTO users (id, username, avatar, handle)
     VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(id) DO UPDATE
     SET username = ?2, avatar = ?3, handle = ?4`,
  )
    .bind(u.id, u.global_name || u.username, u.avatar, u.username)
    .run();

  await startSession(c, { kind: 'discord', id: u.id });
  return c.redirect('/');
});

auth.post('/guest', async (c) => {
  await startSession(c, { kind: 'guest', id: crypto.randomUUID() });
  return c.body(null, 204);
});

auth.post('/logout', (c) => {
  deleteCookie(c, 'session', { path: '/' });
  return c.body(null, 204);
});