import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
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

  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private readonly cardDigitsInput = viewChild<ElementRef<HTMLInputElement>>('cardDigitsInput');

  private formOpenedAtMs = performance.now();

  protected readonly cardDigitsLength = environment.security.cardDigitsLength;
  protected readonly isMockMode = environment.useMockAuthBackend;
  protected readonly isLoading = this.authFlow.isLoading;
  protected readonly honeypotValue = signal('');
  protected readonly showCardDigits = signal(false);

  protected readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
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

  constructor() {
    // Enfoca el correo automáticamente en popups/desktop sin forzar el teclado en móviles táctiles
    afterNextRender(() => {
      if (typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches) {
        this.emailInput()?.nativeElement.focus();
      }
    });
  }

  protected toggleCardDigitsVisibility(): void {
    this.showCardDigits.update((visible) => !visible);
    this.cardDigitsInput()?.nativeElement.focus();
  }

  protected focusCardDigits(event: Event): void {
    if (this.form.controls.email.valid) {
      event.preventDefault();
      this.cardDigitsInput()?.nativeElement.focus();
    }
  }

  protected onFieldInput(): void {
    if (this.authFlow.errorMessage()) {
      this.authFlow.clearError();
    }
  }

  protected async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.email.invalid) {
        this.emailInput()?.nativeElement.focus();
      } else if (this.form.controls.cardDigits.invalid) {
        this.cardDigitsInput()?.nativeElement.focus();
      }
      return;
    }

    const { email, cardDigits } = this.form.getRawValue();
    const clientFillDurationMs = Math.max(0, Math.round(performance.now() - this.formOpenedAtMs));

    try {
      await this.authFlow.submitCredentials({
        email,
        cardDigits,
        honeypotValue: this.honeypotValue(),
        clientFillDurationMs,
      });
    } finally {
      // Evita mantener los dígitos de la tarjeta en el formulario tras el envío y reinicia el cronómetro.
      this.form.controls.cardDigits.reset('');
      this.showCardDigits.set(false);
      this.formOpenedAtMs = performance.now();
    }
  }
}
