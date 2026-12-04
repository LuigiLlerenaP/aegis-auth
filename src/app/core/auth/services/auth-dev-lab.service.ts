import { Service, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';

/**
 * Estado local de toggles del panel DevLab (activo únicamente en entorno mock/desarrollo).
 */
@Service()
export class AuthDevLabService {
  readonly simulateFirstLoginTerms = signal<boolean>(true);

  toggleSimulateFirstLoginTerms(): void {
    if (environment.production && !environment.useMockAuthBackend) {
      return;
    }
    this.simulateFirstLoginTerms.update((active) => !active);
  }
}
