import {
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from './auth.service';

type Message = {
  id: number;
  name: string;
  kind: string;
  text: string;
  at: number;
};

@Component({ templateUrl: './room.page.html' })
export class RoomPage implements OnDestroy {
  private auth = inject(AuthService);
  private name = computed(() => this.auth.user()?.name);
  code = inject(ActivatedRoute).snapshot.paramMap.get('code')!;
  messages = signal<Message[]>([]);
  online = signal(false);
  private ws?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      this.name(); // переподключаемся при смене ника
      untracked(() => this.connect());
    });
  }

  send(box: HTMLInputElement) {
    if (!this.online() || !box.value.trim()) return;
    this.ws!.send(box.value);
    box.value = '';
  }

  color(name: string) {
    const hue = [...name].reduce(
      (h, ch) => (h * 31 + ch.charCodeAt(0)) % 360,
      7,
    );
    return `hsl(${hue} 65% 45%)`;
  }

  ngOnDestroy() {
    this.close();
  }

  private connect() {
    this.close();
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${protocol}://${location.host}/api/chat/${this.code}`;
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => this.online.set(true);
    ws.onclose = () => {
      this.online.set(false);
      this.retry = setTimeout(() => this.connect(), 2000);
    };
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'history') {
        this.messages.set(data.items);
      } else {
        this.messages.update((list) => [...list, data.item].slice(-200));
      }
    };
  }

  private close() {
    clearTimeout(this.retry);
    if (!this.ws) return;
    this.ws.onopen = this.ws.onclose = this.ws.onmessage = null;
    this.ws.close();
    this.online.set(false);
  }
}