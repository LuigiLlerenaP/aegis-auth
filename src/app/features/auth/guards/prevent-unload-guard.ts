import { inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import { AuthFlowStateService } from '../services/auth-flow-state.service';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';

export const preventUnloadGuard: CanDeactivateFn<unknown> = () => {
  const authFlow = inject(AuthFlowStateService);
  const sessionStore = inject(SessionStoreService);

  // Deja salir sin preguntar si ya se autenticó o si el reto OTP ya fue limpiado/expirado
  if (sessionStore.isAuthenticated() || !authFlow.hasActiveChallenge()) {
    return true;
  }

  const shouldLeave = window.confirm(
    'Tienes un código de seguridad (OTP) pendiente de verificar. ¿Deseas salir y cancelar el proceso?',
  );

  if (shouldLeave) {
    authFlow.resetFlow();
  }

  return shouldLeave;
};
