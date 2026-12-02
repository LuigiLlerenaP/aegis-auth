import { Component, signal } from '@angular/core';
import { BrnButton } from '@spartan-ng/brain/button';

@Component({
  selector: 'app-home-page',
  imports: [BrnButton],
  templateUrl: './home-page.html',
})
export class HomePage {
  protected readonly isLoginSimulationActive = signal(false);

  protected toggleLoginSimulation(): void {
    this.isLoginSimulationActive.update((active) => !active);
  }
}
