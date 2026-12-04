import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';
import { AuthFlowStateService } from '../../services/auth-flow-state.service';

@Component({
  selector: 'app-terms-page',
  imports: [BrnButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './terms-page.html',
})
export class TermsPage {
  protected readonly authFlow = inject(AuthFlowStateService);

  protected readonly isLoading = this.authFlow.isLoading;
  protected readonly pendingTerms = this.authFlow.pendingTerms;
  protected readonly hasAccepted = signal(false);

  protected readonly displayVersion = computed(() => {
    const rawVersion = this.pendingTerms()?.termsVersion ?? 'v2026.1';
    return rawVersion.replace(/^v/i, '');
  });

  protected readonly canAccept = computed(() => this.hasAccepted() && !this.isLoading());

  protected onToggleAcceptance(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.hasAccepted.set(input.checked);
    if (this.authFlow.errorMessage()) {
      this.authFlow.clearError();
    }
  }

  protected async onAccept(): Promise<void> {
    if (!this.canAccept()) {
      return;
    }
    await this.authFlow.acceptTerms();
  }

  protected async onReject(): Promise<void> {
    this.authFlow.resetFlow();
    await this.authFlow.returnToCredentialsStep();
  }
}
