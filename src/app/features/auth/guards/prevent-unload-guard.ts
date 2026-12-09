import { inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';
import { ConfirmDialogService } from '../../../shared/ui/components/confirm-dialog/confirm-dialog.service';
import { AuthFlowStateService } from '../services/auth-flow-state.service';

export const preventUnloadGuard: CanDeactivateFn<unknown> = async () => {
  const authFlow = inject(AuthFlowStateService);
  const sessionStore = inject(SessionStoreService);
  const confirmDialog = inject(ConfirmDialogService);

  // Deja salir sin preguntar si ya se autenticó o si el reto OTP ya fue limpiado/expirado
  if (sessionStore.isAuthenticated() || !authFlow.hasActiveChallenge()) {
    return true;
  }

  const shouldLeave = await confirmDialog.confirm({
    title: '¿Cancelar verificación?',
    description:
      'Tienes un código de seguridad (OTP) pendiente de verificar. Si sales ahora, deberás iniciar el proceso nuevamente.',
    confirmLabel: 'Sí, salir',
    cancelLabel: 'Continuar aquí',
  });

  if (shouldLeave) {
    authFlow.resetFlow();
  }

  return shouldLeave;
};
