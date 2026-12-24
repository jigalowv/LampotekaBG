import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  template: `
    <h1>Садитесь за стол</h1>
    <p>С Discord ваш ник сохранится. Гостем можно зайти без регистрации.</p>
    @if (failed) { <p role="alert">Не удалось войти через Discord. Попробуйте ещё раз.</p> }
    <div class="row">
      <a class="button" href="/api/auth/discord">Войти через Discord</a>
      <button (click)="guest()">Войти как гость</button>
    </div>`,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  failed = inject(ActivatedRoute).snapshot.queryParamMap.has('error');

  async guest() {
    await this.auth.guest();
    await this.router.navigateByUrl('/chat');
  }
}
