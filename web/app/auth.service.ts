import { Injectable, signal } from '@angular/core';

export type User = { kind: 'discord' | 'guest'; id: string; name: string; nickname: string | null; discordName: string | null };

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);

  async load() {
    const res = await fetch('/api/me');
    this.user.set(res.ok ? ((await res.json()) as { user: User | null }).user : null);
    return this.user();
  }
  async guest() {
    await fetch('/api/auth/guest', { method: 'POST' });
  }
  async logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    this.user.set(null);
  }
  async setNick(nick: string): Promise<string> {
    const res = await fetch('/api/me/nick', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nick }),
    });
    const data = (await res.json()) as { user?: User; error?: string };
    if (data.user) this.user.set(data.user);
    return data.error ?? '';
  }
}
