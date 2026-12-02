import { Service } from '@angular/core';
import type { RecaptchaAction } from '../../../shared/contracts/recaptcha.contract';
import { environment } from '../../../../environments/environment';

@Service()
export class RecaptchaService {
  async execute(action: RecaptchaAction): Promise<string> {
    const grecaptcha = window.grecaptcha;

    if (grecaptcha) {
      return new Promise<string>((resolve, reject) => {
        grecaptcha.ready(() => {
          grecaptcha.execute(environment.recaptchaSiteKey, { action }).then(resolve).catch(reject);
        });
      });
    }

    // Fallback seguro mientras desarrollas en local con el Mock Interceptor
    return Promise.resolve(`dev_recaptcha_token_${action}_${Date.now()}`);
  }
}
