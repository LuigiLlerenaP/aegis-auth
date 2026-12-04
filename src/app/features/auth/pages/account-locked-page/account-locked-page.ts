import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';
import type { LockReason } from '../../models/auth-flow.model';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';

const LOCK_REASON_LABELS: Record<LockReason, string> = {
  SAND_TRAP_TRIGGERED: 'Protección anti-bot',
  MAX_OTP_ATTEMPTS: 'Intentos OTP agotados',
  RATE_LIMITED: 'Límite de solicitudes',
  ACCOUNT_LOCKED: 'Bloqueo preventivo',
};

@Component({
  selector: 'app-account-locked-page',
  imports: [BrnButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-locked-page.html',
})
export class AccountLockedPage {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authFlow = inject(AuthFlowStateService);

  protected readonly lockout = this.authFlow.lockout;
  private readonly nowEpochMs = signal(Date.now());

  protected readonly reasonLabel = computed(() => {
    const reason = this.lockout()?.reason;
    return reason ? LOCK_REASON_LABELS[reason] : 'Acceso temporalmente pausado';
  });

  protected readonly secondsRemaining = computed(() => {
    const lock = this.lockout();
    if (!lock) {
      return 0;
    }
    return Math.max(0, Math.ceil((lock.unlockAtEpochMs - this.nowEpochMs()) / 1000));
  });

  protected readonly formattedCountdown = computed(() => {
    const total = this.secondsRemaining();
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  });

  protected readonly canRetry = computed(() => this.secondsRemaining() === 0);

  constructor() {
    const intervalId = setInterval(() => {
      this.nowEpochMs.set(Date.now());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  protected async onReturnToLogin(): Promise<void> {
    this.authFlow.resetFlow();
    await this.authFlow.returnToCredentialsStep();
  }
}
