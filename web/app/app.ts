import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
})
export class App {
  auth = inject(AuthService);
  open = signal(false);
  error = signal('');

  async save(nick: string) {
    this.error.set(await this.auth.setNick(nick.trim()));
  }

  async logout() {
    await this.auth.logout();
    location.href = '/';
  }
}