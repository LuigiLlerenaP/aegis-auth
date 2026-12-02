import { computed, inject, Service, signal } from '@angular/core';
import type {
  AuthFlowState,
  IAuthFlow,
  SubmitCredentialsInput,
} from '../../../shared/contracts/iauth-flow.contract';
import { Router } from '@angular/router';
import { RecaptchaService } from '../../../core/auth/security/recaptcha.service';
import { SessionStoreService } from '../../../core/auth/services/session-store.service';
import { AuthApiService } from './auth-api.service';

@Service()
export class AuthFlowStateService implements IAuthFlow {
  private readonly authApi = inject(AuthApiService);
  private readonly recaptcha = inject(RecaptchaService);
  private readonly sessionStore = inject(SessionStoreService);
  private readonly router = inject(Router);

  private readonly stateI = signal<AuthFlowState>({
    isLoading: false,
    errorMessage: null,
    otpChallenge: null,
    lockout: null,
    resendSecondsLeft: 0,
  });

  readonly state = this.stateI.asReadonly();

  readonly hasActiveChallenge = computed(() => {
    const challenge = this.state().otpChallenge;

    return challenge !== null && Date.now() < challenge.expiresAtEpochMs;
  });

  readonly canResendOtp = computed(() => {
    const state = this.state();

    return state.resendSecondsLeft === 0 && !state.isLoading;
  });

  submitCredentials(input: SubmitCredentialsInput): Promise<void> {
    throw new Error('Method not implemented.');
  }
  verifyOtpCode(otpCode: string): Promise<void> {
    throw new Error('Method not implemented.');
  }
  resendOtpCode(): Promise<void> {
    throw new Error('Method not implemented.');
  }
  returnToCredentialsStep(): Promise<void> {
    throw new Error('Method not implemented.');
  }
  clearError(): void {
    throw new Error('Method not implemented.');
  }
  resetFlow(): void {
    throw new Error('Method not implemented.');
  }
}
