import { inject } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';
import { AuthService } from './auth.service';

const ensureUser: CanActivateFn = async () => {
  const auth = inject(AuthService);
  if (!(await auth.load())) {
    await auth.guest();
    await auth.load();
  }
  return true;
};

export const routes: Routes = [
  {
    path: '',
    canActivate: [ensureUser],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./home.page').then((m) => m.HomePage),
      },
      {
        path: 'rules/:game',
        loadComponent: () =>
          import('./rules.page').then((m) => m.RulesPage),
      },
      {
        path: 'room/:code',
        loadComponent: () =>
          import('./room.page').then((m) => m.RoomPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];