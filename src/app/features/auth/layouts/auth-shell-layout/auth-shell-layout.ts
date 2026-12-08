import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { RecaptchaService } from '../../../../core/auth/security/recaptcha.service';
import { AuthDevLabService } from '../../../../core/auth/services/auth-dev-lab.service';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';
import { AuthMobileHeader } from '../../components/auth-mobile-header/auth-mobile-header';
import { AuthErrorBanner } from '../../components/auth-error-banner/auth-error-banner';
import { AuthEditorialPane } from '../../components/auth-editorial-pane/auth-editorial-pane';
import { AuthDevLab } from '../../components/auth-dev-lab/auth-dev-lab';

@Component({
  selector: 'app-auth-shell-layout',
  imports: [
    RouterOutlet,
    AuthMobileHeader,
    AuthErrorBanner,
    AuthEditorialPane,
    AuthDevLab,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-shell-layout.html',
})
export class AuthShellLayout {
  private readonly route = inject(ActivatedRoute);
  protected readonly authFlow = inject(AuthFlowStateService);
  protected readonly recaptcha = inject(RecaptchaService);
  protected readonly devLab = inject(AuthDevLabService);

  protected readonly isMockMode = environment.useMockAuthBackend;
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

  protected toggleBotSimulation(): void {
    this.recaptcha.toggleSimulateLowScoreBot();
  }

  protected toggleFirstLoginTerms(): void {
    this.devLab.toggleSimulateFirstLoginTerms();
  }
}
