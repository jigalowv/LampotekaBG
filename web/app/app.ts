import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    <header>
      <a routerLink="/">Lampoteka BG</a>
      @if (auth.user(); as u) {
        <span>{{ u.name }} <button (click)="logout()">Выйти</button></span>
      }
    </header>
    <main><router-outlet /></main>`,
})
export class App {
  auth = inject(AuthService);
  private router = inject(Router);

  async logout() {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
