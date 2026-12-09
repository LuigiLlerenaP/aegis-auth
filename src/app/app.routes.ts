import type { Routes } from '@angular/router';
import { authActivateChildGuard, authGuard } from './core/auth/guards/auth-guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/credentials' },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((module) => module.routes),
  },
  {
    path: 'dashboard',
    canMatch: [authGuard],
    canActivateChild: [authActivateChildGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((module) => module.routes),
  },
  { path: '**', redirectTo: 'auth/credentials' },
];
