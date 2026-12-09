import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SessionStoreService } from '../../../../core/auth/services/session-store.service';
import { AuthFlowStateService } from '../../../auth/services/auth-flow-state.service';

@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-layout.html',
})
export class DashboardLayout {
  private readonly sessionStore = inject(SessionStoreService);
  private readonly authFlow = inject(AuthFlowStateService);

  protected readonly isProduction = environment.production;
  protected readonly isAuthenticated = this.sessionStore.isAuthenticated;
  protected readonly authenticatedEmail = this.sessionStore.authenticatedEmail;
  protected readonly isLoggingOut = signal(false);
  protected readonly logoutError = signal<string | null>(null);

  protected readonly userInitials = computed(() => {
    const email = this.authenticatedEmail()?.trim();
    if (!email) {
      return 'AE';
    }
    const localPart = email.split('@')[0] ?? email;
    return localPart.slice(0, 2).toUpperCase();
  });

  protected async onLogout(): Promise<void> {
    if (this.isLoggingOut()) {
      return;
    }

    this.isLoggingOut.set(true);
    this.logoutError.set(null);

    try {
      const revoked = await this.authFlow.logout();
      if (!revoked) {
        this.logoutError.set(
          'No pudimos cerrar tu sesión en el servidor. Intenta nuevamente para proteger tu cuenta.',
        );
      }
    } finally {
      this.isLoggingOut.set(false);
    }
  }

  protected dismissLogoutError(): void {
    this.logoutError.set(null);
  }
}
