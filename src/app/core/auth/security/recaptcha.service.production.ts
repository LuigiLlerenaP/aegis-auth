import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type { RecaptchaAction } from '../../../shared/contracts/recaptcha.contract';

export type RecaptchaExecutionMode = 'idle' | 'google-v3' | 'mock-fallback' | 'bot-simulated';

const SCRIPT_ID = 'aegis-google-recaptcha-v3';
const SCRIPT_TIMEOUT_MS = 5000;

@Service()
export class RecaptchaService {
  private readonly document = inject(DOCUMENT);
  private scriptLoadPromise: Promise<boolean> | null = null;

  readonly lastGeneratedToken = signal<string | null>(null);
  readonly lastAction = signal<RecaptchaAction | null>(null);
  readonly simulateLowScoreBot = signal(false);
  readonly executionMode = signal<RecaptchaExecutionMode>('idle');

  async preload(): Promise<boolean> {
    return this.hasSiteKey() ? this.ensureScriptLoaded() : false;
  }

  toggleSimulateLowScoreBot(): void {
    // Deliberately unavailable in production builds.
  }

  async execute(action: RecaptchaAction): Promise<string> {
    this.lastAction.set(action);
    if (!this.hasSiteKey() || !(await this.ensureScriptLoaded())) {
      throw new Error('reCAPTCHA v3 no está configurado o no está disponible.');
    }

    const grecaptcha = typeof window !== 'undefined' ? window.grecaptcha : undefined;
    if (!grecaptcha) throw new Error('reCAPTCHA v3 no está disponible.');

    const token = await new Promise<string>((resolve, reject) => {
      grecaptcha.ready(() => {
        grecaptcha.execute(environment.recaptchaSiteKey, { action }).then(resolve, reject);
      });
    });
    this.executionMode.set('google-v3');
    return token;
  }

  private hasSiteKey(): boolean {
    const key = environment.recaptchaSiteKey?.trim() ?? '';
    return key.length > 0 && key !== 'REEMPLAZAR_CON_SITE_KEY_PRODUCCION';
  }

  private ensureScriptLoaded(): Promise<boolean> {
    if (typeof window !== 'undefined' && window.grecaptcha) return Promise.resolve(true);
    if (this.scriptLoadPromise) return this.scriptLoadPromise;

    this.scriptLoadPromise = new Promise<boolean>((resolve) => {
      const existing = this.document.getElementById(SCRIPT_ID);
      if (existing) {
        if (typeof window !== 'undefined' && Boolean(window.grecaptcha)) {
          resolve(true);
          return;
        }
        existing.remove();
      }

      const script = this.document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(environment.recaptchaSiteKey)}`;
      script.async = true;
      script.defer = true;

      let settled = false;
      const finish = (loaded: boolean): void => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeoutId);
        if (!loaded) {
          script.remove();
          this.scriptLoadPromise = null;
        }
        resolve(loaded);
      };

      const timeoutId = setTimeout(() => {
        finish(false);
      }, SCRIPT_TIMEOUT_MS);

      script.onload = () => {
        finish(typeof window !== 'undefined' && Boolean(window.grecaptcha));
      };
      script.onerror = () => {
        finish(false);
      };
      this.document.head.appendChild(script);
    });
    return this.scriptLoadPromise;
  }
}
