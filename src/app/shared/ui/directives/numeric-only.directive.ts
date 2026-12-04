import { Directive, ElementRef, inject } from '@angular/core';
import { NgControl } from '@angular/forms';

const ALLOWED_NAVIGATION_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

@Directive({
  selector: 'input[appNumericOnly]',
  host: {
    inputmode: 'numeric',
    '(keydown)': 'onKeyDown($event)',
    '(input)': 'onInput($event)',
    '(paste)': 'onPaste($event)',
  },
})
export class NumericOnlyDirective {
  private readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  protected onKeyDown(event: KeyboardEvent): void {
    if (
      ALLOWED_NAVIGATION_KEYS.has(event.key) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    if (!/^\d$/.test(event.key)) {
      event.preventDefault();
    }
  }

  protected onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const sanitized = this.sanitize(input.value, input.maxLength);

    if (sanitized !== input.value) {
      input.value = sanitized;
      this.ngControl?.control?.setValue(sanitized, { emitEvent: true });
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    const pastedText = event.clipboardData?.getData('text') ?? '';
    const digitsOnly = pastedText.replace(/\D+/g, '');

    if (digitsOnly !== pastedText) {
      event.preventDefault();
      const input = this.elementRef.nativeElement;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      const merged = `${input.value.slice(0, start)}${digitsOnly}${input.value.slice(end)}`;
      const sanitized = this.sanitize(merged, input.maxLength);

      input.value = sanitized;
      this.ngControl?.control?.setValue(sanitized, { emitEvent: true });
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  private sanitize(value: string, maxLength: number): string {
    const digits = value.replace(/\D+/g, '');
    return maxLength > 0 ? digits.slice(0, maxLength) : digits;
  }
}
