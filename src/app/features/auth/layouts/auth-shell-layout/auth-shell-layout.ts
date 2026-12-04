import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { BrnButton } from '@spartan-ng/brain/button';
import { BrnSeparator } from '@spartan-ng/brain/separator';
import { environment } from '../../../../../environments/environment';
import { RecaptchaService } from '../../../../core/auth/security/recaptcha.service';
import { AuthDevLabService } from '../../../../core/auth/services/auth-dev-lab.service';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';

@Component({
  selector: 'app-auth-shell-layout',
  imports: [RouterOutlet, BrnButton, BrnSeparator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-shell-layout.html',
})
export class AuthShellLayout {
  private readonly route = inject(ActivatedRoute);
  protected readonly authFlow = inject(AuthFlowStateService);
  protected readonly recaptcha = inject(RecaptchaService);
  protected readonly devLab = inject(AuthDevLabService);

  protected readonly isMockMode = environment.useMockAuthBackend;
  protected readonly isDevLabOpen = signal(false);
  protected readonly errorMessage = this.authFlow.errorMessage;
  protected readonly lastRecaptchaToken = this.recaptcha.lastGeneratedToken;
  protected readonly lastRecaptchaAction = this.recaptcha.lastAction;
  protected readonly simulateLowScoreBot = this.recaptcha.simulateLowScoreBot;
  protected readonly simulateFirstLoginTerms = this.devLab.simulateFirstLoginTerms;
  protected readonly recaptchaMode = this.recaptcha.executionMode;

  constructor() {
    void this.recaptcha.preload();

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const rawReturnUrl = params.get('ReturnUrl') ?? params.get('returnUrl');
      if (rawReturnUrl !== null || this.authFlow.returnUrl() === null) {
        this.authFlow.initReturnUrl(rawReturnUrl);
      }
    });
  }

  protected dismissError(): void {
    this.authFlow.clearError();
  }

  protected toggleDevLab(): void {
    this.isDevLabOpen.update((open) => !open);
  }

  protected toggleBotSimulation(): void {
    this.recaptcha.toggleSimulateLowScoreBot();
  }

  protected toggleFirstLoginTerms(): void {
    this.devLab.toggleSimulateFirstLoginTerms();
  }
}
