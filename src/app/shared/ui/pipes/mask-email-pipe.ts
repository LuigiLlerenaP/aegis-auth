import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({
  name: 'appMaskEmail',
})
export class MaskEmailPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    const trimmed = value.trim();
    const atIndex = trimmed.indexOf('@');
    if (atIndex <= 0 || atIndex === trimmed.length - 1) {
      return trimmed;
    }

    const localPart = trimmed.slice(0, atIndex);
    const domain = trimmed.slice(atIndex + 1);
    const visibleChars = localPart.length <= 2 ? localPart.slice(0, 1) : localPart.slice(0, 2);

    return `${visibleChars}***@${domain}`;
  }
}
