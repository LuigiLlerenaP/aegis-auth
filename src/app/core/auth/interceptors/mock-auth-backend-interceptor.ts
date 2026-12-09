import { HttpErrorResponse, HttpResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { delay, mergeMap, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AUTH_API_ENDPOINTS,
  type AcceptTermsRequestContract,
  type AcceptTermsResponseContract,
  type InitiateLoginRequestContract,
  type InitiateLoginResponseContract,
  type ResendOtpRequestContract,
  type SessionResponseContract,
  type VerifyOtpRequestContract,
  type VerifyOtpResponseContract,
} from '../../../features/auth/contracts/auth-api.contract';
import { AuthMapper } from '../../../features/auth/mappers/auth.mapper';
import type { ProblemDetailsContract } from '../../../shared/contracts/problem-details.contract';
import { AuthDevLabService } from '../services/auth-dev-lab.service';
import { isApiEndpoint } from '../utils/api-request.utils';

type MockChallengeEntry = {
  email: string;
  attemptsLeft: number;
  expiresAtEpochMs: number;
  returnUrl: string | null;
};

type MockPendingTermsEntry = {
  email: string;
  termsVersion: string;
  returnUrl: string | null;
  expiresAtEpochMs: number;
};

const OTP_EXPIRES_IN_SECONDS = 180;
const TERMS_EXPIRES_IN_SECONDS = 300;
const MAX_OTP_ATTEMPTS = 3;
const MOCK_VALID_OTP = '123456';
const CURRENT_TERMS_VERSION = 'v2026.1';

const mockChallenges = new Map<string, MockChallengeEntry>();
const mockPendingTerms = new Map<string, MockPendingTermsEntry>();
let mockAuthenticatedSession: SessionResponseContract = {
  isAuthenticated: false,
  email: null,
};

export const mockAuthBackendInterceptor: HttpInterceptorFn = (req, next) => {
  // The mock must never intercept production traffic, even if configuration is changed by mistake.
  if (environment.production || !environment.useMockAuthBackend) {
    return next(req);
  }

  const matchingEndpoint = Object.values(AUTH_API_ENDPOINTS).some((endpoint) =>
    isApiEndpoint(req.url, environment.apiUrl, endpoint),
  );
  if (!matchingEndpoint) return next(req);

  const devLab = inject(AuthDevLabService);

  return of(null).pipe(
    delay(650), // Simula latencia de red realista (650ms)
    mergeMap(() => {
      // 0. SIMULACIÓN DE GET /api/auth/session
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.session) &&
        req.method === 'GET'
      ) {
        return of(new HttpResponse({ status: 200, body: mockAuthenticatedSession }));
      }

      // 1. SIMULACIÓN DE POST /api/auth/initiate
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.initiateLogin) &&
        req.method === 'POST'
      ) {
        const body = req.body as InitiateLoginRequestContract;
        const honeypot = body.honeypotValue ?? '';

        // Validar reCAPTCHA v3 en el "servidor"
        if (isLowScoreRecaptchaToken(body.recaptchaToken)) {
          return throwRecaptchaBotProblem();
        }

        // Validar Trampa de Arena en el "servidor"
        if (
          honeypot.trim().length > 0 ||
          body.clientFillDurationMs < environment.security.minHumanFillTimeMs
        ) {
          return throwProblem({
            status: 423,
            title: 'Security Lockout',
            detail: 'Comportamiento automatizado detectado por la trampa de arena.',
            errorCode: 'BOT_DETECTED',
            retryAfterSeconds: 300,
          });
        }

        // Regla de prueba: Si escribe "000000" como tarjeta, simulamos cuenta bloqueada
        if (body.cardDigits === '000000') {
          return throwProblem({
            status: 423,
            title: 'Card Locked',
            detail: 'Esta tarjeta presenta un bloqueo preventivo. Comunícate con el banco.',
            errorCode: 'ACCOUNT_LOCKED',
            retryAfterSeconds: 180,
          });
        }

        const challengeId = createChallenge(body.email, body.returnUrl);

        const response: InitiateLoginResponseContract = {
          challengeId,
          maskedEmail: maskEmail(body.email),
          otpExpiresInSeconds: OTP_EXPIRES_IN_SECONDS,
          resendCooldownSeconds: 45,
          maxAttempts: MAX_OTP_ATTEMPTS,
        };

        return of(new HttpResponse({ status: 200, body: response }));
      }

      // 2. SIMULACIÓN DE POST /api/auth/verify-otp
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.verifyOtp) &&
        req.method === 'POST'
      ) {
        const body = req.body as VerifyOtpRequestContract;

        if (isLowScoreRecaptchaToken(body.recaptchaToken)) {
          return throwRecaptchaBotProblem();
        }

        const stored = mockChallenges.get(body.challengeId);

        if (!stored || Date.now() >= stored.expiresAtEpochMs) {
          mockChallenges.delete(body.challengeId);
          return throwProblem({
            status: 401,
            title: 'Challenge Expired',
            detail: 'Tu sesión de verificación expiró. Vuelve a ingresar tus datos.',
            errorCode: 'OTP_EXPIRED',
          });
        }

        // Código OTP válido de prueba: "123456"
        if (body.otpCode !== MOCK_VALID_OTP) {
          stored.attemptsLeft -= 1;

          if (stored.attemptsLeft <= 0) {
            mockChallenges.delete(body.challengeId);
            return throwProblem({
              status: 423,
              title: 'Max Attempts Reached',
              detail: 'Superaste los 3 intentos permitidos. El código ha sido invalidado.',
              errorCode: 'ACCOUNT_LOCKED',
              remainingAttempts: 0,
              retryAfterSeconds: 300,
            });
          }

          return throwProblem({
            status: 401,
            title: 'Invalid OTP',
            detail: `El código ingresado no es válido. Te quedan ${stored.attemptsLeft} ${stored.attemptsLeft === 1 ? 'intento' : 'intentos'}.`,
            errorCode: 'INVALID_OTP',
            remainingAttempts: stored.attemptsLeft,
          });
        }

        // ¡Éxito! Si el toggle DevLab exige Términos y Condiciones, detenemos antes del redirect final
        mockChallenges.delete(body.challengeId);

        if (devLab.simulateFirstLoginTerms()) {
          mockPendingTerms.set(body.challengeId, {
            email: stored.email,
            termsVersion: CURRENT_TERMS_VERSION,
            returnUrl: body.returnUrl ?? stored.returnUrl,
            expiresAtEpochMs: Date.now() + TERMS_EXPIRES_IN_SECONDS * 1000,
          });

          const response: VerifyOtpResponseContract = {
            requiresTermsAcceptance: true,
            termsVersion: CURRENT_TERMS_VERSION,
            redirectUrl: null,
          };

          return of(new HttpResponse({ status: 200, body: response }));
        }

        const redirectUrl = AuthMapper.sanitizeReturnUrl(
          body.returnUrl ?? stored.returnUrl,
          environment.defaultReturnUrl,
        );
        mockAuthenticatedSession = {
          isAuthenticated: true,
          email: stored.email,
        };

        const response: VerifyOtpResponseContract = {
          requiresTermsAcceptance: false,
          redirectUrl,
        };

        return of(new HttpResponse({ status: 200, body: response }));
      }

      // 3. SIMULACIÓN DE POST /api/auth/accept-terms
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.acceptTerms) &&
        req.method === 'POST'
      ) {
        const body = req.body as AcceptTermsRequestContract;
        const pending = mockPendingTerms.get(body.challengeId);

        if (!pending || Date.now() >= pending.expiresAtEpochMs) {
          mockPendingTerms.delete(body.challengeId);
          return throwProblem({
            status: 401,
            title: 'Terms Session Expired',
            detail: 'Tu sesión de aceptación expiró. Vuelve a iniciar el proceso de acceso.',
            errorCode: 'OTP_EXPIRED',
          });
        }

        if (!body.accepted) {
          return throwProblem({
            status: 400,
            title: 'Terms Not Accepted',
            detail: 'Debes aceptar los Términos y Condiciones para continuar al portal.',
          });
        }

        mockPendingTerms.delete(body.challengeId);
        mockAuthenticatedSession = {
          isAuthenticated: true,
          email: pending.email,
        };

        const redirectUrl = AuthMapper.sanitizeReturnUrl(
          body.returnUrl ?? pending.returnUrl,
          environment.defaultReturnUrl,
        );
        const response: AcceptTermsResponseContract = { redirectUrl };

        return of(new HttpResponse({ status: 200, body: response }));
      }

      // 4. SIMULACIÓN DE POST /api/auth/resend-otp
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.resendOtp) &&
        req.method === 'POST'
      ) {
        const body = req.body as ResendOtpRequestContract;

        if (isLowScoreRecaptchaToken(body.recaptchaToken)) {
          return throwRecaptchaBotProblem();
        }

        const previous = mockChallenges.get(body.challengeId);

        if (!previous) {
          return throwProblem({
            status: 401,
            title: 'Challenge Expired',
            detail: 'Tu sesión de verificación expiró. Vuelve a ingresar tus datos.',
            errorCode: 'OTP_EXPIRED',
          });
        }

        mockChallenges.delete(body.challengeId);
        const challengeId = createChallenge(previous.email, previous.returnUrl);

        const response: InitiateLoginResponseContract = {
          challengeId,
          maskedEmail: maskEmail(previous.email),
          otpExpiresInSeconds: OTP_EXPIRES_IN_SECONDS,
          resendCooldownSeconds: 60,
          maxAttempts: MAX_OTP_ATTEMPTS,
        };

        return of(new HttpResponse({ status: 200, body: response }));
      }

      // 4. SIMULACIÓN DE POST /api/auth/logout
      if (
        isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.logout) &&
        req.method === 'POST'
      ) {
        mockAuthenticatedSession = {
          isAuthenticated: false,
          email: null,
        };
        return of(new HttpResponse({ status: 204 }));
      }

      return next(req);
    }),
  );
};

function createChallenge(email: string, returnUrl: string | null): string {
  const challengeId = `chg_${crypto.randomUUID()}`;
  mockChallenges.set(challengeId, {
    email,
    attemptsLeft: MAX_OTP_ATTEMPTS,
    expiresAtEpochMs: Date.now() + OTP_EXPIRES_IN_SECONDS * 1000,
    returnUrl,
  });
  return challengeId;
}

function isLowScoreRecaptchaToken(token: string | null | undefined): boolean {
  return !token || token.trim().length === 0 || token.startsWith('LOW_SCORE_BOT_TOKEN_');
}

function throwRecaptchaBotProblem() {
  return throwProblem({
    status: 423,
    title: 'reCAPTCHA Verification Failed',
    detail:
      'Google reCAPTCHA v3 detectó actividad automatizada (score bajo). Acceso pausado temporalmente.',
    errorCode: 'BOT_DETECTED',
    retryAfterSeconds: 300,
  });
}

function throwProblem(problem: ProblemDetailsContract) {
  return throwError(
    () =>
      new HttpErrorResponse({
        status: problem.status,
        statusText: problem.title,
        error: problem,
      }),
  );
}

function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}***@${domain}`;
}
