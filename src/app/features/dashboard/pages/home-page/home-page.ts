import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SessionStoreService } from '../../../../core/auth/services/session-store.service';

@Component({
  selector: 'app-home-page',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly sessionStore = inject(SessionStoreService);

  protected readonly authenticatedEmail = this.sessionStore.authenticatedEmail;
}
