import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  input,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-otp-code-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  templateUrl: './otp-code-input.html',
})
export class OtpCodeInput {
  readonly length = input<number>(environment.security.otpLength);
  readonly disabled = input<boolean>(false);
  readonly hasError = input<boolean>(false);
  readonly resetTrigger = input<number>(0);

  readonly codeChange = output<string>();
  readonly codeComplete = output<string>();

  protected readonly digitInputs = viewChildren<ElementRef<HTMLInputElement>>('digitInput');
  protected readonly slots = computed(() =>
    Array.from({ length: this.length() }, (_, index) => index),
  );
  protected readonly digits = signal<string[]>(
    Array.from({ length: environment.security.otpLength }, () => ''),
  );

  private lastCompletedCode = '';

  constructor() {
    afterNextRender(() => {
      if (!this.disabled()) {
        this.focusSlot(0);
      }
    });

    effect(() => {
      const targetLength = this.length();
      untracked(() => {
        if (this.digits().length !== targetLength) {
          this.digits.set(Array.from({ length: targetLength }, () => ''));
          this.lastCompletedCode = '';
        }
      });
    });

    effect(() => {
      const trigger = this.resetTrigger();
      if (trigger > 0) {
        untracked(() => {
          this.clearAndFocusFirst();
        });
      }
    });
  }

  protected onInput(index: number, event: Event): void {
    if (this.disabled()) {
      return;
    }

    const inputEl = event.target as HTMLInputElement;
    const rawDigits = inputEl.value.replace(/\D+/g, '');

    if (rawDigits.length === 0) {
      this.updateDigitAt(index, '');
      inputEl.value = '';
      return;
    }

    // Soporta autocompletado nativo (one-time-code) o entrada rápida de múltiples dígitos
    if (rawDigits.length > 1) {
      this.fillFromIndex(index, rawDigits);
      return;
    }

    const digit = rawDigits[0] ?? '';
    inputEl.value = digit;
    this.updateDigitAt(index, digit);

    if (index < this.length() - 1) {
      this.focusSlot(index + 1);
    }
  }

  protected onKeyDown(index: number, event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (event.key === 'Backspace') {
      event.preventDefault();
      const currentDigits = this.digits();
      if (currentDigits[index]) {
        this.updateDigitAt(index, '');
        this.syncInputDomValue(index, '');
      } else if (index > 0) {
        this.updateDigitAt(index - 1, '');
        this.syncInputDomValue(index - 1, '');
        this.focusSlot(index - 1);
      }
      return;
    }

    if (event.key === 'Delete') {
      event.preventDefault();
      this.updateDigitAt(index, '');
      this.syncInputDomValue(index, '');
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusSlot(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < this.length() - 1) {
      event.preventDefault();
      this.focusSlot(index + 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      this.focusSlot(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      this.focusSlot(this.length() - 1);
      return;
    }

    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !/^\d$/.test(event.key)
    ) {
      event.preventDefault();
    }
  }

  protected onPaste(index: number, event: ClipboardEvent): void {
    event.preventDefault();
    if (this.disabled()) {
      return;
    }

    const pasted = event.clipboardData?.getData('text') ?? '';
    const digitsOnly = pasted.replace(/\D+/g, '');
    if (!digitsOnly) {
      return;
    }

    // Si pega un código completo, siempre llena desde la primera casilla
    const startIndex = digitsOnly.length >= this.length() ? 0 : index;
    this.fillFromIndex(startIndex, digitsOnly);
  }

  protected onFocus(event: FocusEvent): void {
    const inputEl = event.target as HTMLInputElement;
    inputEl.select();
  }

  private fillFromIndex(startIndex: number, rawDigits: string): void {
    const maxLen = this.length();
    const next = [...this.digits()];
    let cursor = startIndex;

    for (const char of rawDigits) {
      if (cursor >= maxLen) {
        break;
      }
      next[cursor] = char;
      this.syncInputDomValue(cursor, char);
      cursor += 1;
    }

    this.commitDigits(next);

    const nextFocusIndex = Math.min(cursor, maxLen - 1);
    this.focusSlot(nextFocusIndex);
  }

  private updateDigitAt(index: number, digit: string): void {
    const next = [...this.digits()];
    next[index] = digit;
    this.commitDigits(next);
  }

  private commitDigits(next: string[]): void {
    this.digits.set(next);
    const code = next.join('');
    this.codeChange.emit(code);

    const isComplete = next.length === this.length() && next.every((slot) => /^\d$/.test(slot));
    if (isComplete && code !== this.lastCompletedCode) {
      this.lastCompletedCode = code;
      this.codeComplete.emit(code);
    } else if (!isComplete) {
      this.lastCompletedCode = '';
    }
  }

  private clearAndFocusFirst(): void {
    const empty = Array.from({ length: this.length() }, () => '');
    this.digits.set(empty);
    this.lastCompletedCode = '';
    this.codeChange.emit('');

    const inputs = this.digitInputs();
    for (const ref of inputs) {
      ref.nativeElement.value = '';
    }
    this.focusSlot(0);
  }

  private syncInputDomValue(index: number, value: string): void {
    const ref = this.digitInputs()[index];
    if (ref) {
      ref.nativeElement.value = value;
    }
  }

  private focusSlot(index: number): void {
    const ref = this.digitInputs()[index];
    if (ref) {
      ref.nativeElement.focus();
      ref.nativeElement.select();
    }
  }
}
