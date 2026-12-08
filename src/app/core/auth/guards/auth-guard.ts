import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';
import { SessionStoreService } from '../services/session-store.service';

export const authGuard: CanMatchFn = async (_route, segments) => {
  const sessionStore = inject(SessionStoreService);
  const router = inject(Router);

  await sessionStore.restoreSession();

  if (sessionStore.isAuthenticated()) {
    return true;
  }

  const attemptedPath = '/' + segments.map((segment) => segment.path).join('/');
  const shouldIncludeReturnUrl = attemptedPath !== '/' && attemptedPath !== '/dashboard';

  return router.createUrlTree(['/auth/credentials'], {
    queryParams: shouldIncludeReturnUrl ? { returnUrl: attemptedPath } : undefined,
  });
};
