import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { RecaptchaService } from '../../../../core/auth/security/recaptcha.service';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';
import { AuthBrandLogo } from '../../components/auth-brand-logo/auth-brand-logo';
import { AuthErrorBanner } from '../../components/auth-error-banner/auth-error-banner';

@Component({
  selector: 'app-auth-shell-layout',
  imports: [RouterOutlet, AuthBrandLogo, AuthErrorBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-shell-layout.production.html',
})
export class AuthShellLayout {
  private readonly route = inject(ActivatedRoute);
  protected readonly authFlow = inject(AuthFlowStateService);
  protected readonly recaptcha = inject(RecaptchaService);

  protected readonly errorMessage = this.authFlow.errorMessage;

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
}
