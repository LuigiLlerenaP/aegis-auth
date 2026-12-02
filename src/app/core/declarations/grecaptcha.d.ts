import type { RecaptchaAction } from '../contracts/recaptcha.types';

declare global {
  interface Window {
    readonly grecaptcha?: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: RecaptchaAction }) => Promise<string>;
    };
  }
}

export {};
