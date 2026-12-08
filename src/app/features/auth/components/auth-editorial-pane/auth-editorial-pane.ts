import { Component } from '@angular/core';
import { AuthBrandLogo } from '../auth-brand-logo/auth-brand-logo';

@Component({
  selector: 'app-auth-editorial-pane',
  imports: [AuthBrandLogo],
  templateUrl: './auth-editorial-pane.html',
})
export class AuthEditorialPane {
  protected readonly securityFeatures = [
    'Verificación 2FA OTP',
    'Protección Anti-Fraude',
    'Conexión Cifrada OpenIddict',
  ];
}
