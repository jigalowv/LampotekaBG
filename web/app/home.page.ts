import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

type RoomResponse = {
  code?: string;
  needPassword?: boolean;
  error?: string;
};

@Component({
  imports: [RouterLink],
  templateUrl: './home.page.html',
})
export class HomePage {
  private router = inject(Router);
  tab = signal<'join' | 'create'>('join');
  needPassword = signal(false);
  password = signal('');
  error = signal('');

  select(tab: 'join' | 'create') {
    this.tab.set(tab);
    this.needPassword.set(false);
    this.password.set('');
    this.error.set('');
  }

  join(code: string) {
    return this.send('/join', { code, password: this.password() });
  }

  create() {
    return this.send('', { password: this.password() });
  }

  private async send(path: string, body: object) {
    const res = await fetch(`/api/rooms${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as RoomResponse;
    this.error.set(data.error ?? '');
    if (data.needPassword) this.needPassword.set(true);
    if (data.code) await this.router.navigate(['/room', data.code]);
  }
}