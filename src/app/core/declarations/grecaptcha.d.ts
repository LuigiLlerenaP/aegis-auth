import type { RecaptchaAction } from '../../shared/contracts/recaptcha.contract';

declare global {
  interface Window {
    readonly grecaptcha?: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: RecaptchaAction }) => Promise<string>;
    };
  }
}

export {};
