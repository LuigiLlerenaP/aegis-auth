import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  UrlTree,
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
} from '@angular/router';
import { signal } from '@angular/core';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';
import { ConfirmDialogService } from '../../../shared/ui/components/confirm-dialog/confirm-dialog.service';
import { AuthFlowStateService } from '../services/auth-flow-state.service';
import { preventUnloadGuard } from './prevent-unload-guard';
import { requireChallengeGuard } from './require-challenge-guard';
import { requireTermsGuard } from './require-terms-guard';
import { requireLockoutGuard } from './require-lockout-guard';

describe('Auth flow route guards', () => {
  let router: Router;
  const authFlowStub = {
    hasActiveChallenge: signal(false),
    hasPendingTerms: signal(false),
    lockout: signal<unknown>(null),
    resetFlow: vi.fn(),
  };
  const sessionStoreStub = {
    isAuthenticated: signal(false),
  };
  const confirmDialogStub = {
    confirm: vi.fn<() => Promise<boolean>>().mockResolvedValue(false),
  };

  beforeEach(() => {
    authFlowStub.hasActiveChallenge.set(false);
    authFlowStub.hasPendingTerms.set(false);
    authFlowStub.lockout.set(null);
    authFlowStub.resetFlow.mockReset();
    sessionStoreStub.isAuthenticated.set(false);
    confirmDialogStub.confirm.mockReset().mockResolvedValue(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthFlowStateService, useValue: authFlowStub },
        { provide: SessionStoreService, useValue: sessionStoreStub },
        { provide: ConfirmDialogService, useValue: confirmDialogStub },
      ],
    });

    router = TestBed.inject(Router);
  });

  const mockRoute = {
    queryParams: { ReturnUrl: '/connect/authorize?client_id=web' },
  } as unknown as ActivatedRouteSnapshot;
  const mockState = {} as RouterStateSnapshot;

  it('requireChallengeGuard preserva ReturnUrl al redirigir sin reto activo', () => {
    const result = TestBed.runInInjectionContext(() => requireChallengeGuard(mockRoute, mockState));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/auth/credentials?ReturnUrl=%2Fconnect%2Fauthorize%3Fclient_id%3Dweb',
    );
  });

  it('requireTermsGuard preserva ReturnUrl al redirigir sin términos pendientes', () => {
    const result = TestBed.runInInjectionContext(() => requireTermsGuard(mockRoute, mockState));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/auth/credentials?ReturnUrl=%2Fconnect%2Fauthorize%3Fclient_id%3Dweb',
    );
  });

  it('requireLockoutGuard preserva ReturnUrl al redirigir sin bloqueo activo', () => {
    const result = TestBed.runInInjectionContext(() => requireLockoutGuard(mockRoute, mockState));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/auth/credentials?ReturnUrl=%2Fconnect%2Fauthorize%3Fclient_id%3Dweb',
    );
  });

  it('preventUnloadGuard usa ConfirmDialogService y reinicia el flujo solo si el usuario confirma', async () => {
    authFlowStub.hasActiveChallenge.set(true);
    confirmDialogStub.confirm.mockResolvedValueOnce(false);

    const stayResult = await TestBed.runInInjectionContext(() =>
      preventUnloadGuard({}, mockRoute, mockState, mockState),
    );
    expect(stayResult).toBe(false);
    expect(authFlowStub.resetFlow).not.toHaveBeenCalled();

    confirmDialogStub.confirm.mockResolvedValueOnce(true);
    const leaveResult = await TestBed.runInInjectionContext(() =>
      preventUnloadGuard({}, mockRoute, mockState, mockState),
    );
    expect(leaveResult).toBe(true);
    expect(authFlowStub.resetFlow).toHaveBeenCalledTimes(1);
  });
});
