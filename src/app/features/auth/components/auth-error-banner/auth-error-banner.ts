import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-auth-error-banner',
  imports: [],
  templateUrl: './auth-error-banner.html',
})
export class AuthErrorBanner {
  message = input.required<string>();
  dismiss = output<void>();
}
