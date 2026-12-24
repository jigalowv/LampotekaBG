import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './auth.service';

const signedIn: CanActivateFn = async () => {
  const router = inject(Router);
  return (await inject(AuthService).load()) ? true : router.parseUrl('/login');
};

// новые разделы сайта добавляются сюда
export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login.page').then((m) => m.LoginPage) },
  { path: 'chat', canActivate: [signedIn], loadComponent: () => import('./chat.page').then((m) => m.ChatPage) },
  { path: '**', redirectTo: 'chat' },
];
