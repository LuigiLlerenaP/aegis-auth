import type { CanDeactivateFn } from '@angular/router';

export const preventUnloadGuard: CanDeactivateFn<unknown> = (component, currentRoute, currentState, nextState) => {
  return true;
};
