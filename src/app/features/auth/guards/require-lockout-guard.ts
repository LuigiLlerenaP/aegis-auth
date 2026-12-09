import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthFlowStateService } from '../services/auth-flow-state.service';

export const requireLockoutGuard: CanActivateFn = (route) => {
  const authFlow = inject(AuthFlowStateService);
  const router = inject(Router);

  if (authFlow.lockout() !== null) {
    return true;
  }

  return router.createUrlTree(['/auth/credentials'], {
    queryParams: route.queryParams,
  });
};
