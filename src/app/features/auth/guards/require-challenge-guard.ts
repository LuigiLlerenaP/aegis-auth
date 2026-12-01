import type { CanActivateFn } from '@angular/router';

export const requireChallengeGuard: CanActivateFn = (route, state) => {
  return true;
};
