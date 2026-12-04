import { Router, type CanActivateFn } from '@angular/router';

import { inject } from '@angular/core';
import { SessionStoreService } from '../services/session-store.service';

export const guestGuard: CanActivateFn = () => {
  const sessionStore = inject(SessionStoreService);
  const router = inject(Router);

  if (sessionStore.isAuthenticated()) {
    return router.createUrlTree(['/dashboard']);
  }

  return true;
};
