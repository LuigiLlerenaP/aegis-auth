import { computed, Service, signal } from '@angular/core';
import type { AuthSession, UserSessionProfile } from '../../../features/auth/models/session.model';

@Service()
export class SessionStoreService {
  private readonly sessionState = signal<AuthSession | null>(null); //estado privado

  // maneja el estdo de  gurad  intrepres  y ui
  readonly session = this.sessionState.asReadonly();
  readonly currentUser = computed<UserSessionProfile | null>(
    () => this.sessionState()?.user ?? null,
  );
  readonly accessToken = computed<string | null>(() => this.sessionState()?.accessToken ?? null);

  readonly isAuthenticated = computed<boolean>(() => {
    const active = this.sessionState();
    if (!active) {
      return false;
    }
    const currentTimeWithSafetyMargin = Date.now() + 10_000;
    return currentTimeWithSafetyMargin < active.expiresAtEpochMs;
  });

  setSession(session: AuthSession): void {
    this.sessionState.set(session);
  }

  clearSession(): void {
    this.sessionState.set(null);
  }

  hasRole(role: string): boolean {
    const roles = this.currentUser()?.roles ?? [];
    return roles.includes(role);
  }
}
