import { TestBed } from '@angular/core/testing';
import { ConfirmDialogService } from './confirm-dialog.service';

describe('ConfirmDialogService', () => {
  let service: ConfirmDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfirmDialogService);
  });

  it('abre el diálogo real de Spartan UI y resuelve true al confirmar', async () => {
    const promise = service.confirm({
      title: '¿Cancelar verificación?',
      description: 'Perderás el código OTP pendiente.',
      confirmLabel: 'Sí, salir',
      cancelLabel: 'Continuar aquí',
    });

    TestBed.tick();
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
    const confirmBtn = buttons.find((btn) => btn.textContent?.trim() === 'Sí, salir');
    expect(confirmBtn).toBeTruthy();

    confirmBtn!.click();
    TestBed.tick();
    await expect(promise).resolves.toBe(true);
  });

  it('abre el diálogo real de Spartan UI y resuelve false al cancelar', async () => {
    const promise = service.confirm({
      title: '¿Cancelar verificación?',
      description: 'Perderás el código OTP pendiente.',
      confirmLabel: 'Sí, salir',
      cancelLabel: 'Continuar aquí',
    });

    TestBed.tick();
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
    const cancelBtn = buttons.find((btn) => btn.textContent?.trim() === 'Continuar aquí');
    expect(cancelBtn).toBeTruthy();

    cancelBtn!.click();
    TestBed.tick();
    await expect(promise).resolves.toBe(false);
  });
});
