import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';

@Component({
  selector: 'app-auth-error-banner',
  imports: [BrnButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-error-banner.html',
})
export class AuthErrorBanner {
  message = input.required<string>();
  dismiss = output<void>();
}
