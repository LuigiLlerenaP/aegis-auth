import { Component } from '@angular/core';
import { AuthBrandLogo } from '../auth-brand-logo/auth-brand-logo';

@Component({
  selector: 'app-auth-editorial-pane',
  imports: [AuthBrandLogo],
  templateUrl: './auth-editorial-pane.html',
})
export class AuthEditorialPane {
  protected readonly securityFeatures = [
    'Correo y últimos dígitos de tarjeta',
    'Código de un solo uso por correo',
    'Sesión gestionada en el servidor',
  ];
}
