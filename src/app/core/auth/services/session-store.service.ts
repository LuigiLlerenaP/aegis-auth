import { computed, inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AUTH_API_ENDPOINTS,
  type SessionResponseContract,
} from '../../../features/auth/contracts/auth-api.contract';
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
  private readonly http = inject(HttpClient);
  private readonly sessionState = signal<CookieSessionState>(ANONYMOUS_SESSION);
  private readonly restorationPromise = signal<Promise<void> | null>(null);

  readonly session = this.sessionState.asReadonly();
  readonly isAuthenticated = computed<boolean>(() => this.sessionState().isAuthenticated);
  readonly authenticatedEmail = computed<string | null>(() => this.sessionState().email);

  restoreSession(): Promise<void> {
    const existing = this.restorationPromise();
    if (existing) {
      return existing;
    }

    const restoration = firstValueFrom(
      this.http.get<SessionResponseContract>(
        `${environment.apiUrl}${AUTH_API_ENDPOINTS.session}`,
        { withCredentials: true },
      ),
    )
      .then((session) => {
        if (session.isAuthenticated) {
          this.markAuthenticated(session.email);
        } else {
          this.clearSession();
        }
      })
      .catch(() => this.clearSession())
      .finally(() => this.restorationPromise.set(null));

    this.restorationPromise.set(restoration);
    return restoration;
  }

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
