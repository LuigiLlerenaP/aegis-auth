import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnButton } from '@spartan-ng/brain/button';
import { BrnInput } from '@spartan-ng/brain/input';
import { BrnLabel } from '@spartan-ng/brain/label';
import { environment } from '../../../../../environments/environment';
import { HoneypotField } from '../../../../shared/ui/components/honeypot-field/honeypot-field';
import { NumericOnlyDirective } from '../../../../shared/ui/directives/numeric-only.directive';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';

@Component({
  selector: 'app-credentials-page',
  imports: [
    ReactiveFormsModule,
    BrnButton,
    BrnInput,
    BrnLabel,
    NumericOnlyDirective,
    HoneypotField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './credentials-page.html',
})
export class CredentialsPage {
  private readonly formBuilder = inject(FormBuilder);
  protected readonly authFlow = inject(AuthFlowStateService);

  private readonly formOpenedAtMs = performance.now();

  protected readonly cardDigitsLength = environment.security.cardDigitsLength;
  protected readonly isMockMode = environment.useMockAuthBackend;
  protected readonly isLoading = this.authFlow.isLoading;
  protected readonly honeypotValue = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    cardDigits: [
      '',
      [
        Validators.required,
        Validators.minLength(environment.security.cardDigitsLength),
        Validators.maxLength(environment.security.cardDigitsLength),
        Validators.pattern(/^\d{6}$/),
      ],
    ],
  });

  protected onFieldInput(): void {
    if (this.authFlow.errorMessage()) {
      this.authFlow.clearError();
    }
  }

  protected async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, cardDigits } = this.form.getRawValue();
    const clientFillDurationMs = Math.max(0, Math.round(performance.now() - this.formOpenedAtMs));

    await this.authFlow.submitCredentials({
      email,
      cardDigits,
      honeypotValue: this.honeypotValue(),
      clientFillDurationMs,
    });
  }
}
