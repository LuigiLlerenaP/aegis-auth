import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({
  name: 'appMaskEmail',
})
export class MaskEmailPipe implements PipeTransform {
  transform(value: unknown, ...args: unknown[]): unknown {
    return value;
  }
}
