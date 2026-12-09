import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type { RecaptchaAction } from '../../../shared/contracts/recaptcha.contract';

export type RecaptchaExecutionMode = 'idle' | 'google-v3' | 'mock-fallback' | 'bot-simulated';

const RECAPTCHA_SCRIPT_ID = 'aegis-google-recaptcha-v3';
const GOOGLE_V2_TEST_SITE_KEY = '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI';
const PLACEHOLDER_SITE_KEY = 'REEMPLAZAR_CON_SITE_KEY_PRODUCCION';
const SCRIPT_LOAD_TIMEOUT_MS = 5000;

@Service()
export class RecaptchaService {
  private readonly document = inject(DOCUMENT);

  private scriptLoadPromise: Promise<boolean> | null = null;

  // Signals reactivos para inspección en desarrollo / panel de pruebas
  readonly lastGeneratedToken = signal<string | null>(null);
  readonly lastAction = signal<RecaptchaAction | null>(null);
  readonly simulateLowScoreBot = signal<boolean>(false);
  readonly executionMode = signal<RecaptchaExecutionMode>('idle');

  /**
   * Precarga el script de Google reCAPTCHA v3 en <head> si existe una SiteKey v3 real.
   * Llamarlo al montar el layout de login permite a Google recolectar telemetría antes del submit.
   */
  async preload(): Promise<boolean> {
    if (!this.hasRealV3SiteKey()) {
      return false;
    }
    return this.ensureScriptLoaded();
  }

  toggleSimulateLowScoreBot(): void {
    if (environment.production && !environment.useMockAuthBackend) {
      return;
    }
    this.simulateLowScoreBot.update((active) => !active);
  }

  async execute(action: RecaptchaAction): Promise<string> {
    this.lastAction.set(action);

    // 1. Modo de prueba: simular detección de bot con puntaje bajo (solo dev/mock)
    if ((!environment.production || environment.useMockAuthBackend) && this.simulateLowScoreBot()) {
      const botToken = `LOW_SCORE_BOT_TOKEN_${action}_${Date.now()}`;
      this.lastGeneratedToken.set(botToken);
      this.executionMode.set('bot-simulated');
      return botToken;
    }

    // 2. Intentar cargar y ejecutar Google reCAPTCHA v3 real si hay SiteKey v3 configurada
    if (this.hasRealV3SiteKey()) {
      const loaded = await this.ensureScriptLoaded();
      const grecaptcha = typeof window !== 'undefined' ? window.grecaptcha : undefined;

      if (loaded && grecaptcha) {
        try {
          const token = await new Promise<string>((resolve, reject) => {
            grecaptcha.ready(() => {
              grecaptcha.execute(environment.recaptchaSiteKey, { action }).then(resolve, reject);
            });
          });
          this.lastGeneratedToken.set(token);
          this.executionMode.set('google-v3');
          return token;
        } catch (error) {
          if (environment.production && !environment.useMockAuthBackend) {
            throw error;
          }
        }
      }
    }

    // 3. Fallback realista para desarrollo local / offline sin SiteKey v3
    if (!environment.production || environment.useMockAuthBackend) {
      const randomSuffix =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now()}${Math.random().toString(36).slice(2, 12)}`;
      const mockToken = `03AFcWeA_${action}_${randomSuffix}`;
      this.lastGeneratedToken.set(mockToken);
      this.executionMode.set('mock-fallback');
      return mockToken;
    }

    throw new Error(
      'Google reCAPTCHA v3 no está disponible. Configura una SiteKey v3 válida en environment.ts y verifica conectividad con google.com/recaptcha.',
    );
  }

  private hasRealV3SiteKey(): boolean {
    const key = environment.recaptchaSiteKey?.trim() ?? '';
    return (
      key.length > 0 &&
      key !== PLACEHOLDER_SITE_KEY &&
      key !== GOOGLE_V2_TEST_SITE_KEY
    );
  }

  private ensureScriptLoaded(): Promise<boolean> {
    if (typeof window !== 'undefined' && window.grecaptcha) {
      return Promise.resolve(true);
    }

    if (this.scriptLoadPromise) {
      return this.scriptLoadPromise;
    }

    this.scriptLoadPromise = new Promise<boolean>((resolve) => {
      const existingScript = this.document.getElementById(RECAPTCHA_SCRIPT_ID);
      if (existingScript) {
        if (typeof window !== 'undefined' && Boolean(window.grecaptcha)) {
          resolve(true);
          return;
        }
        existingScript.remove();
      }

      const script = this.document.createElement('script');
      script.id = RECAPTCHA_SCRIPT_ID;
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
      }, SCRIPT_LOAD_TIMEOUT_MS);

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
