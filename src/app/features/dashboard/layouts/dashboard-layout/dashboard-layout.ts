import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SessionStoreService } from '../../../../core/auth/services/session-store.service';
import { AuthFlowStateService } from '../../../auth/services/auth-flow-state.service';

@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet],
  templateUrl: './dashboard-layout.html',
})
export class DashboardLayout {
  private readonly sessionStore = inject(SessionStoreService);
  private readonly authFlow = inject(AuthFlowStateService);

  protected readonly isProduction = environment.production;
  protected readonly isAuthenticated = this.sessionStore.isAuthenticated;
  protected readonly authenticatedEmail = this.sessionStore.authenticatedEmail;

  protected readonly userInitials = computed(() => {
    const email = this.authenticatedEmail()?.trim();
    if (!email) {
      return 'AE';
    }
    const localPart = email.split('@')[0] ?? email;
    return localPart.slice(0, 2).toUpperCase();
  });

  protected async onLogout(): Promise<void> {
    await this.authFlow.logout();
  }
}
