import type { Routes } from '@angular/router';
import { authGuard } from './core/auth/guards/auth-guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/credentials' },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((module) => module.routes),
  },
  {
    path: 'dashboard',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((module) => module.routes),
  },
  { path: '**', redirectTo: 'auth/credentials' },
];
