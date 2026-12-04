import { computed, Service, signal } from '@angular/core';
import type { CookieSessionState } from '../../../features/auth/models/session.model';

const ANONYMOUS_SESSION: CookieSessionState = {
  isAuthenticated: false,
  email: null,
} as const;

/**
 * Almacena únicamente el estado mínimo de UI de sesión (sin JWT ni tokens).
 * La sesión real la gestiona ASP.NET Core Identity / OpenIddict vía cookies HttpOnly.
 */
@Service()
export class SessionStoreService {
  private readonly sessionState = signal<CookieSessionState>(ANONYMOUS_SESSION);

  readonly session = this.sessionState.asReadonly();
  readonly isAuthenticated = computed<boolean>(() => this.sessionState().isAuthenticated);
  readonly authenticatedEmail = computed<string | null>(() => this.sessionState().email);

  markAuthenticated(email: string | null = null): void {
    this.sessionState.set({
      isAuthenticated: true,
      email,
    });
  }

  clearSession(): void {
    this.sessionState.set(ANONYMOUS_SESSION);
  }
}
