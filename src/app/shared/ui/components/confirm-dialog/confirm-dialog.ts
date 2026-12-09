import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnAlertDialogDescription, BrnAlertDialogTitle } from '@spartan-ng/brain/alert-dialog';
import { BrnButton } from '@spartan-ng/brain/button';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';

export type ConfirmDialogData = {
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
};

@Component({
  selector: 'app-confirm-dialog',
  imports: [BrnAlertDialogTitle, BrnAlertDialogDescription, BrnButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  private readonly dialogRef = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly data = injectBrnDialogContext<ConfirmDialogData>();

  protected onCancel(): void {
    this.dialogRef.close(false);
  }

  protected onConfirm(): void {
    this.dialogRef.close(true);
  }
}
