import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthFlowStateService } from './auth-flow-state.service';
import { AuthApiService } from './auth-api.service';
import { RecaptchaService } from '../../../core/auth/security/recaptcha.service';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';

describe('AuthFlowStateService', () => {
  let service: AuthFlowStateService;
  let authApiMock: {
    initiateLogin: ReturnType<typeof vi.fn>;
    verifyOtp: ReturnType<typeof vi.fn>;
    acceptTerms: ReturnType<typeof vi.fn>;
    resendOtp: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let recaptchaMock: { execute: ReturnType<typeof vi.fn> };
  let sessionStoreMock: {
    clearSession: ReturnType<typeof vi.fn>;
    markAuthenticated: ReturnType<typeof vi.fn>;
  };
  let routerMock: { navigate: ReturnType<typeof vi.fn>; navigateByUrl: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authApiMock = {
      initiateLogin: vi.fn(),
      verifyOtp: vi.fn(),
      acceptTerms: vi.fn(),
      resendOtp: vi.fn(),
      logout: vi.fn(),
    };
    recaptchaMock = {
      execute: vi.fn().mockResolvedValue('valid-recaptcha-token'),
    };
    sessionStoreMock = {
      clearSession: vi.fn(),
      markAuthenticated: vi.fn(),
    };
    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
      navigateByUrl: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthFlowStateService,
        { provide: AuthApiService, useValue: authApiMock },
        { provide: RecaptchaService, useValue: recaptchaMock },
        { provide: SessionStoreService, useValue: sessionStoreMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    service = TestBed.inject(AuthFlowStateService);
  });

  it('no descuenta intentos OTP ni bloquea si falla reCAPTCHA localmente', async () => {
    authApiMock.initiateLogin.mockReturnValue(
      of({
        challengeId: 'chg_123',
        maskedEmail: 'us***@aegis.dev',
        otpExpiresInSeconds: 180,
        resendCooldownSeconds: 45,
        maxAttempts: 3,
      }),
    );

    await service.submitCredentials({
      email: 'user@aegis.dev',
      cardDigits: '123456',
      honeypotValue: '',
      clientFillDurationMs: 1200,
    });

    expect(service.otpChallenge()?.remainingAttempts).toBe(3);

    recaptchaMock.execute.mockRejectedValueOnce(new Error('reCAPTCHA blocked'));
    await service.verifyOtpCode('123456');

    expect(service.otpChallenge()?.remainingAttempts).toBe(3);
    expect(service.lockout()).toBeNull();
    expect(service.errorMessage()).toContain('reCAPTCHA');
  });

  it('limpia pendingTerms y redirige a credenciales si acceptTerms expira con OTP_EXPIRED', async () => {
    authApiMock.initiateLogin.mockReturnValue(
      of({
        challengeId: 'chg_terms',
        maskedEmail: 'us***@aegis.dev',
        otpExpiresInSeconds: 180,
        resendCooldownSeconds: 45,
        maxAttempts: 3,
      }),
    );
    authApiMock.verifyOtp.mockReturnValue(
      of(
        new HttpResponse({
          status: 200,
          body: {
            requiresTermsAcceptance: true,
            termsVersion: 'v2026.1',
            redirectUrl: null,
          },
        }),
      ),
    );
    authApiMock.acceptTerms.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              title: 'Terms Session Expired',
              status: 401,
              detail: 'Tu sesión de aceptación expiró.',
              errorCode: 'OTP_EXPIRED',
            },
          }),
      ),
    );

    await service.submitCredentials({
      email: 'user@aegis.dev',
      cardDigits: '123456',
      honeypotValue: '',
      clientFillDurationMs: 1200,
    });
    await service.verifyOtpCode('123456');
    expect(service.hasPendingTerms()).toBe(true);

    await service.acceptTerms();

    expect(service.hasPendingTerms()).toBe(false);
    expect(routerMock.navigate).toHaveBeenLastCalledWith(['/auth/credentials'], {
      queryParamsHandling: 'preserve',
    });
  });

  it('logout exitoso limpia sesión y elimina returnUrl anterior', async () => {
    service.initReturnUrl('/connect/authorize?client_id=portal');
    expect(service.returnUrl()).toBe('/connect/authorize?client_id=portal');

    authApiMock.logout.mockReturnValue(of(void 0));
    const result = await service.logout();

    expect(result).toBe(true);
    expect(sessionStoreMock.clearSession).toHaveBeenCalledTimes(1);
    expect(service.returnUrl()).toBeNull();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/auth/credentials']);
  });

  it('logout fallido no limpia sesión silenciosamente ni redirige', async () => {
    authApiMock.logout.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, statusText: 'Server Error' })),
    );

    const result = await service.logout();

    expect(result).toBe(false);
    expect(sessionStoreMock.clearSession).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });
});
