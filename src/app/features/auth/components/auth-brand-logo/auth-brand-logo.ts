import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-brand-logo',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-brand-logo.html',
})
export class AuthBrandLogo {
  readonly title = input<string>('Aegis');
  readonly subtitle = input<string>('');
  readonly compact = input<boolean>(false);
}
