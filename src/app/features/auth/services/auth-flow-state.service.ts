import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { readXsrfTokenCookie } from '../../../core/auth/interceptors/auth-token-interceptor';
import { RecaptchaService } from '../../../core/auth/security/recaptcha.service';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';
import {
  INITIAL_AUTH_FLOW_STATE,
  type AuthFlowState,
  type IAuthFlow,
  type SubmitCredentialsInput,
} from '../../../shared/contracts/iauth-flow.contract';
import type { ProblemDetailsContract } from '../../../shared/contracts/problem-details.contract';
import { AUTH_API_ENDPOINTS } from '../contracts/auth-api.contract';
import { AuthMapper } from '../mappers/auth.mapper';
import type { LockReason, OtpChallengeState } from '../models/auth-flow.model';
import { AuthApiService } from './auth-api.service';

@Service()
export class AuthFlowStateService implements IAuthFlow {
  private readonly authApi = inject(AuthApiService);
  private readonly recaptcha = inject(RecaptchaService);
  private readonly sessionStore = inject(SessionStoreService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private cooldownTimerId: ReturnType<typeof setInterval> | null = null;
  private challengeExpiryTimerId: ReturnType<typeof setTimeout> | null = null;

  // --- Único átomo de estado reactivo ---
  private readonly stateSignal = signal<AuthFlowState>(INITIAL_AUTH_FLOW_STATE);

  // --- Estado y Selectores Computados ---
  readonly state = this.stateSignal.asReadonly();
  readonly isLoading = computed(() => this.stateSignal().isLoading);
  readonly errorMessage = computed(() => this.stateSignal().errorMessage);
  readonly returnUrl = computed(() => this.stateSignal().returnUrl);
  readonly otpChallenge = computed(() => this.stateSignal().otpChallenge);
  readonly pendingTerms = computed(() => this.stateSignal().pendingTerms);
  readonly lockout = computed(() => this.stateSignal().lockout);
  readonly resendSecondsLeft = computed(() => this.stateSignal().resendSecondsLeft);

  readonly hasActiveChallenge = computed(() => {
    const challenge = this.stateSignal().otpChallenge;
    return challenge !== null && Date.now() < challenge.expiresAtEpochMs;
  });

  readonly hasPendingTerms = computed(() => this.stateSignal().pendingTerms !== null);

  readonly canResendOtp = computed(() => {
    const { resendSecondsLeft, isLoading, otpChallenge } = this.stateSignal();
    return otpChallenge !== null && resendSecondsLeft === 0 && !isLoading;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.clearAllTimers());
  }

  initReturnUrl(rawUrl: string | null | undefined): void {
    const sanitized = AuthMapper.sanitizeReturnUrl(rawUrl, environment.defaultReturnUrl);
    this.patchState({ returnUrl: sanitized });
  }

  async submitCredentials(input: SubmitCredentialsInput): Promise<void> {
    if (this.isLoading()) {
      return;
    }

    this.patchState({ isLoading: true, errorMessage: null, lockout: null });

    try {
      // 1. Token reCAPTCHA + llamada HTTP al Paso 1 (enviando señales anti-bot al servidor)
      const recaptchaToken = await this.recaptcha.execute('login_initiate');
      const currentReturnUrl = this.stateSignal().returnUrl;

      const response = await firstValueFrom(
        this.authApi.initiateLogin({
          ...input,
          email: input.email.trim().toLowerCase(),
          recaptchaToken,
          returnUrl: currentReturnUrl,
        }),
      );

      // 2. Mapeo limpio de Contract -> Model y actualización atómica
      const challenge = AuthMapper.toOtpChallengeState(response, input.email);
      this.patchState({ otpChallenge: challenge });

      this.scheduleChallengeExpiry(challenge.expiresAtEpochMs);
      this.startResendCooldown(response.resendCooldownSeconds);
      await this.router.navigate(['/auth/otp'], { queryParamsHandling: 'preserve' });
    } catch (error) {
      await this.handleApiError(error);
    } finally {
      this.patchState({ isLoading: false });
    }
  }

  async verifyOtpCode(otpCode: string): Promise<void> {
    if (this.isLoading()) {
      return;
    }

    const challenge = this.otpChallenge();
    if (!challenge || Date.now() >= challenge.expiresAtEpochMs) {
      this.expireCurrentChallenge();
      await this.router.navigate(['/auth/credentials'], { queryParamsHandling: 'preserve' });
      return;
    }

    this.patchState({ isLoading: true, errorMessage: null });
    let nativeSubmitTriggered = false;

    try {
      const recaptchaToken = await this.recaptcha.execute('login_verify_otp');
      const currentReturnUrl = this.stateSignal().returnUrl;

      // Modo B: Envío nativo <form method="POST"> para que el navegador siga HTTP 302 LocalRedirect(returnUrl)
      if (environment.useNativeFormPostOnOtpVerify && !environment.useMockAuthBackend) {
        this.submitOtpViaNativeFormPost({
          challengeId: challenge.challengeId,
          otpCode,
          recaptchaToken,
          returnUrl: currentReturnUrl,
        });
        nativeSubmitTriggered = true;
        return;
      }

      // Modo A: Respuesta HTTP 200 OK (puede exigir Términos y Condiciones o redirigir directo)
      const httpResponse = await firstValueFrom(
        this.authApi.verifyOtp({
          challengeId: challenge.challengeId,
          otpCode,
          recaptchaToken,
          returnUrl: currentReturnUrl,
        }),
      );

      if (httpResponse.body?.requiresTermsAcceptance) {
        this.clearAllTimers();
        this.patchState({
          otpChallenge: null,
          resendSecondsLeft: 0,
          errorMessage: null,
          pendingTerms: {
            challengeId: challenge.challengeId,
            termsVersion: httpResponse.body.termsVersion ?? 'v2026.1',
            rawEmail: challenge.rawEmail,
          },
        });
        await this.router.navigate(['/auth/terms'], { queryParamsHandling: 'preserve' });
        return;
      }

      const rawRedirectUrl =
        httpResponse.body?.redirectUrl ??
        httpResponse.headers.get('X-Redirect-Url') ??
        httpResponse.headers.get('Location') ??
        currentReturnUrl;

      await this.completeAuthenticationRedirect(rawRedirectUrl, challenge.rawEmail);
    } catch (error) {
      await this.handleOtpError(error, challenge);
    } finally {
      if (!nativeSubmitTriggered) {
        this.patchState({ isLoading: false });
      }
    }
  }

  async acceptTerms(): Promise<void> {
    if (this.isLoading()) {
      return;
    }

    const pending = this.pendingTerms();
    if (!pending) {
      await this.router.navigate(['/auth/credentials'], { queryParamsHandling: 'preserve' });
      return;
    }

    this.patchState({ isLoading: true, errorMessage: null });

    try {
      const currentReturnUrl = this.stateSignal().returnUrl;
      const httpResponse = await firstValueFrom(
        this.authApi.acceptTerms({
          challengeId: pending.challengeId,
          termsVersion: pending.termsVersion,
          accepted: true,
          returnUrl: currentReturnUrl,
        }),
      );

      const rawRedirectUrl =
        httpResponse.body?.redirectUrl ??
        httpResponse.headers.get('X-Redirect-Url') ??
        httpResponse.headers.get('Location') ??
        currentReturnUrl;

      await this.completeAuthenticationRedirect(rawRedirectUrl, pending.rawEmail);
    } catch (error) {
      await this.handleApiError(error);
    } finally {
      this.patchState({ isLoading: false });
    }
  }

  async resendOtpCode(): Promise<void> {
    const challenge = this.otpChallenge();
    if (!challenge || !this.canResendOtp()) {
      return;
    }

    this.patchState({ isLoading: true, errorMessage: null });

    try {
      const recaptchaToken = await this.recaptcha.execute('login_resend_otp');
      const response = await firstValueFrom(
        this.authApi.resendOtp({
          challengeId: challenge.challengeId,
          recaptchaToken,
        }),
      );

      const nextChallenge = AuthMapper.toOtpChallengeState(response, challenge.rawEmail);
      this.patchState({ otpChallenge: nextChallenge });
      this.scheduleChallengeExpiry(nextChallenge.expiresAtEpochMs);
      this.startResendCooldown(response.resendCooldownSeconds);
    } catch (error) {
      await this.handleApiError(error);
    } finally {
      this.patchState({ isLoading: false });
    }
  }

  async logout(): Promise<boolean> {
    try {
      await firstValueFrom(this.authApi.logout());
      this.sessionStore.clearSession();
      this.resetFlow(false);
      await this.router.navigate(['/auth/credentials']);
      return true;
    } catch {
      return false;
    }
  }

  async returnToCredentialsStep(): Promise<void> {
    const navigated = await this.router.navigate(['/auth/credentials'], {
      queryParamsHandling: 'preserve',
    });

    if (!navigated) {
      return;
    }

    this.clearAllTimers();
    this.patchState({
      errorMessage: null,
      otpChallenge: null,
      pendingTerms: null,
      resendSecondsLeft: 0,
    });
  }

  clearError(): void {
    this.patchState({ errorMessage: null });
  }

  resetFlow(preserveReturnUrl = true): void {
    this.clearAllTimers();
    const preservedReturnUrl = preserveReturnUrl ? this.stateSignal().returnUrl : null;
    this.stateSignal.set({
      ...INITIAL_AUTH_FLOW_STATE,
      returnUrl: preservedReturnUrl,
    });
  }

  // --- Helpers Privados Limpios ---

  private patchState(patch: Partial<AuthFlowState>): void {
    this.stateSignal.update((current) => ({ ...current, ...patch }));
  }

  private submitOtpViaNativeFormPost(fields: {
    readonly challengeId: string;
    readonly otpCode: string;
    readonly recaptchaToken: string;
    readonly returnUrl: string | null;
  }): void {
    const actionUrl = `${environment.apiUrl}${AUTH_API_ENDPOINTS.verifyOtp}`;
    const resolvedAction = new URL(actionUrl, window.location.origin);
    if (resolvedAction.origin !== window.location.origin) {
      throw new Error('Destino de verificación OTP no permitido fuera del origen actual.');
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${resolvedAction.pathname}${resolvedAction.search}`;
    form.style.display = 'none';

    const appendField = (name: string, value: string): void => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    };

    appendField('challengeId', fields.challengeId);
    appendField('otpCode', fields.otpCode);
    appendField('recaptchaToken', fields.recaptchaToken);

    if (fields.returnUrl) {
      appendField('returnUrl', fields.returnUrl);
    }

    const xsrfToken = readXsrfTokenCookie();
    if (xsrfToken) {
      appendField('__RequestVerificationToken', xsrfToken);
    }

    document.body.appendChild(form);
    this.clearAllTimers();
    form.submit();
    form.remove();
  }

  private async handleOtpError(error: unknown, challenge: OtpChallengeState): Promise<void> {
    // Errores locales (p. ej. reCAPTCHA bloqueado/sin red) no deben descontar intentos válidos del OTP
    if (!(error instanceof HttpErrorResponse)) {
      this.patchState({
        errorMessage:
          'No pudimos completar la verificación de seguridad (reCAPTCHA). Verifica tu conexión o bloqueadores de scripts e intenta nuevamente.',
      });
      return;
    }

    const problem = this.extractProblemDetails(error);

    if (problem?.errorCode === 'OTP_EXPIRED') {
      this.expireCurrentChallenge(problem.detail);
      return;
    }

    if (problem?.status === 423 || problem?.status === 429) {
      const reason =
        problem.status === 429
          ? 'RATE_LIMITED'
          : problem.remainingAttempts === 0
            ? 'MAX_OTP_ATTEMPTS'
            : this.resolveLockReason(problem);
      await this.transitionToLockout(
        reason,
        problem.detail || 'Superaste el número máximo de intentos del código OTP.',
        problem.retryAfterSeconds ?? 300,
      );
      return;
    }

    // Errores de red o servidor (5xx) no deben descontar intentos válidos del usuario
    if (error.status === 0 || error.status >= 500) {
      this.patchState({
        errorMessage:
          problem?.detail ?? 'No pudimos conectar con el servidor. Intenta nuevamente en unos segundos.',
      });
      return;
    }

    const remainingAttempts =
      problem?.remainingAttempts ?? Math.max(0, challenge.remainingAttempts - 1);

    if (remainingAttempts <= 0) {
      await this.transitionToLockout(
        'MAX_OTP_ATTEMPTS',
        problem?.detail ?? 'Superaste el número máximo de intentos del código OTP.',
        problem?.retryAfterSeconds ?? 300,
      );
      return;
    }

    this.patchState({
      otpChallenge: { ...challenge, remainingAttempts },
      errorMessage:
        problem?.detail ?? `Código incorrecto. Te quedan ${remainingAttempts} intentos.`,
    });
  }

  private async handleApiError(error: unknown): Promise<void> {
    if (!(error instanceof HttpErrorResponse)) {
      this.patchState({
        errorMessage:
          'No pudimos completar la verificación de seguridad (reCAPTCHA). Verifica tu conexión o bloqueadores de scripts e intenta nuevamente.',
      });
      return;
    }

    const problem = this.extractProblemDetails(error);

    if (problem?.errorCode === 'OTP_EXPIRED') {
      const hadPendingTerms = this.pendingTerms() !== null;
      this.expireCurrentChallenge(problem.detail);
      if (hadPendingTerms) {
        await this.router.navigate(['/auth/credentials'], { queryParamsHandling: 'preserve' });
      }
      return;
    }

    if (problem?.status === 423 || problem?.status === 429) {
      await this.transitionToLockout(
        this.resolveLockReason(problem),
        problem.detail || 'Demasiados intentos. Acceso bloqueado temporalmente.',
        problem.retryAfterSeconds ?? 120,
      );
      return;
    }

    if (error.status === 0 || error.status >= 500) {
      this.patchState({
        errorMessage:
          problem?.detail ?? 'No pudimos conectar con el servidor. Intenta nuevamente en unos segundos.',
      });
      return;
    }

    this.patchState({
      errorMessage: problem?.detail ?? 'No pudimos validar tus credenciales. Intenta nuevamente.',
    });
  }

  private resolveLockReason(problem: ProblemDetailsContract): LockReason {
    if (problem.status === 429 || problem.errorCode === 'RATE_LIMITED') {
      return 'RATE_LIMITED';
    }
    if (problem.errorCode === 'BOT_DETECTED') {
      return 'SAND_TRAP_TRIGGERED';
    }
    if (problem.errorCode === 'ACCOUNT_LOCKED') {
      return 'ACCOUNT_LOCKED';
    }
    return 'SAND_TRAP_TRIGGERED';
  }

  private async completeAuthenticationRedirect(
    rawRedirectUrl: string | null | undefined,
    authenticatedEmail: string,
  ): Promise<void> {
    const safeRedirectUrl = AuthMapper.sanitizeReturnUrl(
      rawRedirectUrl,
      environment.defaultReturnUrl,
    );

    this.resetFlow();

    // En desarrollo con mock hacia /dashboard navegamos por Angular Router; en IDP real redirigimos el navegador
    if (environment.useMockAuthBackend && safeRedirectUrl.startsWith('/dashboard')) {
      this.sessionStore.markAuthenticated(authenticatedEmail);
      await this.router.navigateByUrl(safeRedirectUrl);
      return;
    }

    window.location.replace(safeRedirectUrl);
  }

  private async transitionToLockout(
    reason: LockReason,
    message: string,
    retryAfterSeconds: number,
  ): Promise<void> {
    this.clearAllTimers();
    this.patchState({
      otpChallenge: null,
      pendingTerms: null,
      errorMessage: null,
      resendSecondsLeft: 0,
      lockout: {
        reason,
        message,
        unlockAtEpochMs: Date.now() + retryAfterSeconds * 1000,
      },
    });
    await this.router.navigate(['/auth/locked'], { queryParamsHandling: 'preserve' });
  }

  private extractProblemDetails(error: unknown): ProblemDetailsContract | null {
    if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
      return error.error as ProblemDetailsContract;
    }
    return null;
  }

  private scheduleChallengeExpiry(expiresAtEpochMs: number): void {
    this.clearChallengeExpiryTimer();
    const delayMs = expiresAtEpochMs - Date.now();
    if (delayMs <= 0) {
      this.expireCurrentChallenge();
      return;
    }
    this.challengeExpiryTimerId = setTimeout(() => {
      this.expireCurrentChallenge();
    }, delayMs);
  }

  private expireCurrentChallenge(
    message = 'Tu sesión de verificación expiró. Vuelve a ingresar tus datos.',
  ): void {
    this.clearAllTimers();
    this.patchState({
      otpChallenge: null,
      pendingTerms: null,
      resendSecondsLeft: 0,
      errorMessage: message,
    });
  }

  private startResendCooldown(seconds: number): void {
    this.clearCooldownTimer();
    const initialSeconds = Math.max(0, Math.floor(seconds));
    this.patchState({ resendSecondsLeft: initialSeconds });

    if (initialSeconds <= 0) {
      return;
    }

    this.cooldownTimerId = setInterval(() => {
      const next = this.stateSignal().resendSecondsLeft - 1;
      if (next <= 0) {
        this.patchState({ resendSecondsLeft: 0 });
        this.clearCooldownTimer();
      } else {
        this.patchState({ resendSecondsLeft: next });
      }
    }, 1000);
  }

  private clearCooldownTimer(): void {
    if (this.cooldownTimerId !== null) {
      clearInterval(this.cooldownTimerId);
      this.cooldownTimerId = null;
    }
  }

  private clearChallengeExpiryTimer(): void {
    if (this.challengeExpiryTimerId !== null) {
      clearTimeout(this.challengeExpiryTimerId);
      this.challengeExpiryTimerId = null;
    }
  }

  private clearAllTimers(): void {
    this.clearCooldownTimer();
    this.clearChallengeExpiryTimer();
  }
}
