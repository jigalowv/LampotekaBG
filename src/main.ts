import { Component, signal, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  template: `
    <h1>Бросок кубика на сервере</h1>
    <p class="die" aria-live="polite">{{ value() }}</p>
    <button (click)="roll()" [disabled]="busy()">Бросить кубик</button>
    <p>{{ message() }}</p>
  `,
  styles: `
    :host { display: block; text-align: center; font-family: Georgia, serif; padding: 2rem 1rem; }
    .die { width: 6rem; line-height: 6rem; margin: 1.5rem auto; border: 4px solid #315c4a; border-radius: 1rem; font-size: 3rem; }
    button { font: inherit; padding: .7rem 1.4rem; background: #315c4a; color: white; border: 0; border-radius: .4rem; }
  `,
})
class App {
  value = signal<number | string>('?');
  busy = signal(false);
  message = signal('');

  async roll() {
    this.busy.set(true);
    this.message.set('Ждём сервер.');
    try {
      const { apiUrl } = await (await fetch('config.json')).json();
      const response = await fetch(`${apiUrl}/api/roll`);
      if (!response.ok) throw new Error();
      this.value.set((await response.json()).value);
      this.message.set('Сервер ответил.');
    } catch {
      this.message.set('Нет связи с API. Проверьте, что сайт запущен через npm start.');
    } finally {
      this.busy.set(false);
    }
  }
}

bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
