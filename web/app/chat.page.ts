import { Component, OnDestroy, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

type Message = { id: number; name: string; kind: string; text: string; at: number };

@Component({
  template: `
    <h1>Общий чат</h1>
    @if (auth.user(); as u) {
      <form class="row" (submit)="$event.preventDefault(); rename(nick.value)">
        <input #nick aria-label="Ваш ник" placeholder="Ваш ник" maxlength="24" [value]="u.nickname ?? ''">
        <button>Сохранить ник</button>
        @if (u.kind === 'discord') {
          <button type="button" (click)="nick.value = ''; rename('')">Взять ник из Discord ({{ u.discordName }})</button>
        }
      </form>
    }
    @if (error()) { <p role="alert">{{ error() }}</p> }
    <div class="log" aria-live="polite">
      <div>
        @for (m of messages(); track m.id) {
          <p><span class="token" [style.background]="color(m.name)"></span><b>{{ m.name }}</b>
            @if (m.kind === 'guest') { <small>(гость)</small> } {{ m.text }}</p>
        } @empty { <p>Пока тихо. Напишите первое сообщение.</p> }
      </div>
    </div>
    <form class="row" (submit)="$event.preventDefault(); send(box)">
      <input #box aria-label="Сообщение" placeholder="Сообщение" maxlength="500" autocomplete="off">
      <button [disabled]="!online()">{{ online() ? 'Отправить' : 'Подключение…' }}</button>
    </form>`,
})
export class ChatPage implements OnDestroy {
  auth = inject(AuthService);
  messages = signal<Message[]>([]);
  online = signal(false);
  error = signal('');
  private ws?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;

  constructor() { this.connect(); }

  private connect() {
    clearTimeout(this.retry);
    this.close();
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/chat/main`);
    this.ws = ws;
    ws.onopen = () => this.online.set(true);
    ws.onclose = () => {
      this.online.set(false);
      this.retry = setTimeout(() => this.connect(), 2000);
    };
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'history') this.messages.set(data.items);
      else this.messages.update((list) => [...list, data.item].slice(-200));
    };
  }

  private close() {
    if (!this.ws) return;
    this.ws.onclose = this.ws.onmessage = this.ws.onopen = null;
    this.ws.close();
    this.online.set(false);
  }

  async rename(nick: string) {
    const error = await this.auth.setNick(nick.trim());
    this.error.set(error);
    if (!error) this.connect(); // переподключаемся с новым именем
  }

  send(box: HTMLInputElement) {
    if (!this.online() || !box.value.trim()) return;
    this.ws!.send(box.value);
    box.value = '';
  }

  color(name: string) {
    const hue = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
    return `hsl(${hue} 65% 45%)`;
  }

  ngOnDestroy() {
    clearTimeout(this.retry);
    this.close();
  }
}
