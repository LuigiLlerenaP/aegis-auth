import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';
import { environment } from '../../../../../environments/environment';
import { OtpCodeInput } from '../../../../shared/ui/components/otp-code-input/otp-code-input';
import { MaskEmailPipe } from '../../../../shared/ui/pipes/mask-email-pipe';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';

@Component({
  selector: 'app-otp-verify-page',
  imports: [BrnButton, OtpCodeInput, MaskEmailPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './otp-verify-page.html',
})
export class OtpVerifyPage {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authFlow = inject(AuthFlowStateService);

  protected readonly otpLength = environment.security.otpLength;
  protected readonly attemptSlots = [1, 2, 3] as const;
  protected readonly isLoading = this.authFlow.isLoading;
  protected readonly errorMessage = this.authFlow.errorMessage;
  protected readonly otpChallenge = this.authFlow.otpChallenge;
  protected readonly hasActiveChallenge = this.authFlow.hasActiveChallenge;
  protected readonly canResendOtp = this.authFlow.canResendOtp;
  protected readonly resendSecondsLeft = this.authFlow.resendSecondsLeft;

  protected readonly otpCode = signal('');
  protected readonly resetTrigger = signal(0);
  private readonly nowEpochMs = signal(Date.now());

  protected readonly expiresInSeconds = computed(() => {
    const challenge = this.otpChallenge();
    if (!challenge) {
      return 0;
    }
    return Math.max(0, Math.ceil((challenge.expiresAtEpochMs - this.nowEpochMs()) / 1000));
  });

  protected readonly formattedExpiry = computed(() => {
    const total = this.expiresInSeconds();
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  });

  protected readonly isExpiringSoon = computed(
    () => this.expiresInSeconds() > 0 && this.expiresInSeconds() <= 30,
  );

  protected readonly canSubmit = computed(
    () =>
      !this.isLoading() &&
      this.hasActiveChallenge() &&
      this.otpCode().length === this.otpLength,
  );

  private lastChallengeId: string | null = null;
  private hadError = false;

  constructor() {
    const intervalId = setInterval(() => {
      this.nowEpochMs.set(Date.now());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(intervalId));

    // Limpia y reenfoca las 6 casillas al recibir un error de OTP o al reenviar un nuevo reto
    effect(() => {
      const challengeId = this.otpChallenge()?.challengeId ?? null;
      const error = this.errorMessage();

      untracked(() => {
        const challengeChanged =
          challengeId !== null && this.lastChallengeId !== null && challengeId !== this.lastChallengeId;
        const newErrorArrived = error !== null && !this.hadError;

        this.lastChallengeId = challengeId;
        this.hadError = error !== null;

        if (challengeChanged || newErrorArrived) {
          this.otpCode.set('');
          this.resetTrigger.update((count) => count + 1);
        }
      });
    });
  }

  protected onCodeChange(code: string): void {
    this.otpCode.set(code);
    if (code.length > 0 && this.errorMessage()) {
      this.authFlow.clearError();
    }
  }

  protected async onVerify(code: string = this.otpCode()): Promise<void> {
    if (code.length !== this.otpLength || this.isLoading()) {
      return;
    }
    await this.authFlow.verifyOtpCode(code);
  }

  protected async onResend(): Promise<void> {
    await this.authFlow.resendOtpCode();
  }

  protected async onReturnToCredentials(): Promise<void> {
    await this.authFlow.returnToCredentialsStep();
  }
}
