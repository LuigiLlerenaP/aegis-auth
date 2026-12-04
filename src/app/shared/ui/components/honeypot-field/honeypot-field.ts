import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/**
 * Campo trampa de arena (honeypot) invisible para usuarios humanos y lectores de pantalla.
 * Se oculta fuera del viewport (en vez de display: none) para atrapar bots que completan formularios.
 */
@Component({
  selector: 'app-honeypot-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './honeypot-field.html',
})
export class HoneypotField {
  readonly fieldName = input<string>('company_website');
  readonly value = model<string>('');

  protected onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value.set(target.value);
  }
}
