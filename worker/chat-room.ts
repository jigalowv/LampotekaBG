import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';

type Player = { name: string; kind: string; last: number };

export class ChatRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      `CREATE TABLE IF NOT EXISTS messages (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         name TEXT, kind TEXT, text TEXT, at INTEGER
       )`,
    );
  }

  async fetch(request: Request) {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      name: decodeURIComponent(request.headers.get('X-User-Name')!),
      kind: request.headers.get('X-User-Kind')!,
      last: 0,
    } satisfies Player);
    const items = this.ctx.storage.sql
      .exec('SELECT * FROM messages ORDER BY id DESC LIMIT 50')
      .toArray()
      .reverse();
    server.send(JSON.stringify({ type: 'history', items }));
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string') return;
    const p = ws.deserializeAttachment() as Player;
    const text = data.trim().slice(0, 500);
    const at = Date.now();
    if (!text || at - p.last < 700) return;
    ws.serializeAttachment({ ...p, last: at });

    const sql = this.ctx.storage.sql;
    const item = sql
      .exec(
        `INSERT INTO messages (name, kind, text, at)
         VALUES (?, ?, ?, ?) RETURNING *`,
        p.name,
        p.kind,
        text,
        at,
      )
      .one();
    sql.exec('DELETE FROM messages WHERE id <= ?', Number(item['id']) - 200);
    const message = JSON.stringify({ type: 'message', item });
    for (const s of this.ctx.getWebSockets()) s.send(message);
  }
}