import type { Routes } from '@angular/router';
import { guestGuard } from '../../core/auth/guards/guest-guard';
import { preventUnloadGuard } from './guards/prevent-unload-guard';
import { requireChallengeGuard } from './guards/require-challenge-guard';
import { requireLockoutGuard } from './guards/require-lockout-guard';
import { requireTermsGuard } from './guards/require-terms-guard';
import { AuthShellLayout } from './layouts/auth-shell-layout/auth-shell-layout';
import { AccountLockedPage } from './pages/account-locked-page/account-locked-page';
import { CredentialsPage } from './pages/credentials-page/credentials-page';
import { OtpVerifyPage } from './pages/otp-verify-page/otp-verify-page';
import { TermsPage } from './pages/terms-page/terms-page';

export const routes: Routes = [
  {
    path: '',
    component: AuthShellLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'credentials' },
      {
        path: 'credentials',
        component: CredentialsPage,
        canActivate: [guestGuard],
        title: 'Aegis Auth | Iniciar sesión',
      },
      {
        path: 'otp',
        component: OtpVerifyPage,
        canActivate: [requireChallengeGuard],
        canDeactivate: [preventUnloadGuard],
        title: 'Aegis Auth | Verificación OTP',
      },
      {
        path: 'terms',
        component: TermsPage,
        canActivate: [requireTermsGuard],
        title: 'Aegis Auth | Términos y Condiciones',
      },
      {
        path: 'locked',
        component: AccountLockedPage,
        canActivate: [guestGuard, requireLockoutGuard],
        title: 'Aegis Auth | Acceso pausado',
      },
    ],
  },
];
