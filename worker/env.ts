/// <reference types="@cloudflare/workers-types" />
export interface Env {
  DB: D1Database;
  CHAT: DurableObjectNamespace;
  APP_URL: string;
  DISCORD_CLIENT_ID: string;
  DISCORD_CLIENT_SECRET: string;
  SESSION_SECRET: string;
}
