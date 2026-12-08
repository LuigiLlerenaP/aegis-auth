import { Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-brand-logo',
  imports: [],
  templateUrl: './auth-brand-logo.html',
})
export class AuthBrandLogo {
  readonly subtitle = input.required<string>();
  readonly title = input.required<string>();
  readonly compact = input<boolean>();
}
