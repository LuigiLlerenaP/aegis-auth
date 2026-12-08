import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';

@Component({
  selector: 'app-auth-dev-lab',
  imports: [BrnButton],
  templateUrl: './auth-dev-lab.html',
})
export class AuthDevLab {
  recaptchaMode = input.required<string>();

  simulateFirstLoginTerms = input(false);
  simulateLowScoreBot = input(false);

  lastRecaptchaToken = input<string | null>(null);
  lastRecaptchaAction = input<string | null>(null);

  toggleFirstLoginTerms = output<void>();
  toggleBotSimulation = output<void>();

  protected readonly isOpen = signal(false);
  protected readonly copyFeedback = signal<string | null>(null);

  private readonly destroyRef = inject(DestroyRef);
  private feedbackTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearFeedbackTimer();
    });
  }

  protected async copy(value: string, label: string): Promise<void> {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API no disponible');
      }

      await navigator.clipboard.writeText(value);

      this.showCopyFeedback(`${label} copiado`);
    } catch {
      this.showCopyFeedback('No se pudo copiar. Revisa los permisos del navegador.');
    }
  }

  private showCopyFeedback(message: string): void {
    this.clearFeedbackTimer();

    this.copyFeedback.set(message);

    this.feedbackTimer = setTimeout(() => {
      this.copyFeedback.set(null);
      this.feedbackTimer = undefined;
    }, 2000);
  }

  private clearFeedbackTimer(): void {
    if (this.feedbackTimer === undefined) {
      return;
    }

    clearTimeout(this.feedbackTimer);
    this.feedbackTimer = undefined;
  }
}
