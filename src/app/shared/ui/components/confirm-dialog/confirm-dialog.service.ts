import { inject, Service } from '@angular/core';
import { BRN_ALERT_DIALOG_DEFAULT_OPTIONS } from '@spartan-ng/brain/alert-dialog';
import { BrnDialogService } from '@spartan-ng/brain/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialog, type ConfirmDialogData } from './confirm-dialog';

export type ConfirmDialogOptions = {
  readonly title: string;
  readonly description: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
};

@Service()
export class ConfirmDialogService {
  private readonly dialogService = inject(BrnDialogService);

  async confirm(options: ConfirmDialogOptions): Promise<boolean> {
    const context: ConfirmDialogData = {
      title: options.title,
      description: options.description,
      confirmLabel: options.confirmLabel ?? 'Confirmar',
      cancelLabel: options.cancelLabel ?? 'Cancelar',
    };

    const dialogRef = this.dialogService.open<ConfirmDialogData, boolean>(
      ConfirmDialog,
      undefined,
      context,
      {
        ...BRN_ALERT_DIALOG_DEFAULT_OPTIONS,
        role: 'alertdialog',
        hasBackdrop: true,
        closeOnOutsidePointerEvents: false,
        backdropClass: [
          'bg-gray-950/45',
          'backdrop-blur-[2px]',
          'data-open:animate-in',
          'data-open:fade-in-0',
          'data-closed:animate-out',
          'data-closed:fade-out-0',
        ],
        panelClass: [
          'outline-none',
          'data-open:animate-in',
          'data-open:fade-in-0',
          'data-open:zoom-in-95',
          'data-closed:animate-out',
          'data-closed:fade-out-0',
          'data-closed:zoom-out-95',
        ],
      },
    );

    const confirmed = await firstValueFrom(dialogRef.closed$);
    return confirmed === true;
  }
}
