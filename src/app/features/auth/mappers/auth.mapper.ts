import type { InitiateLoginResponseContract } from '../contracts/auth-api.contract';
import type { OtpChallengeState } from '../models/auth-flow.model';

const SAFE_RELATIVE_PATH_REGEX = /^\/(?!\/|\\)/;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;

export const AuthMapper = {
  /**
   * Convierte la respuesta HTTP del Paso 1 (Contract) al estado del reto OTP (Model)
   */
  toOtpChallengeState(
    contract: InitiateLoginResponseContract,
    rawEmail: string,
    nowEpochMs: number = Date.now(),
  ): OtpChallengeState {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const challengeExpiresAtEpochMs = nowEpochMs + contract.otpExpiresInSeconds * 1000;
    const maxAttempts = Math.max(1, Math.floor(contract.maxAttempts));
    return {
      rawEmail: normalizedEmail,
      challengeId: contract.challengeId,
      maskedEmail: contract.maskedEmail,
      maxAttempts,
      remainingAttempts: maxAttempts,
      expiresAtEpochMs: challengeExpiresAtEpochMs,
    };
  },

  /**
   * Sanitiza el ReturnUrl recibido de YARP/OpenIddict o del backend para evitar Open Redirects.
   * Permite únicamente rutas relativas internas que inicien con un único '/' (ej. '/connect/authorize?...'),
   * validando también tras la normalización de URL para bloquear bypasses como '/.//host' o '/..//host'.
   */
  sanitizeReturnUrl(rawUrl: string | null | undefined, fallbackUrl: string): string {
    const safeFallback =
      SAFE_RELATIVE_PATH_REGEX.test(fallbackUrl) && !fallbackUrl.includes('\\')
        ? fallbackUrl
        : '/dashboard';

    if (!rawUrl) {
      return safeFallback;
    }

    const trimmed = rawUrl.trim();
    if (
      trimmed.length === 0 ||
      trimmed.includes('\\') ||
      CONTROL_CHARS_REGEX.test(trimmed) ||
      !SAFE_RELATIVE_PATH_REGEX.test(trimmed)
    ) {
      return safeFallback;
    }

    try {
      const dummyOrigin = 'https://idp.aegis.local';
      const parsed = new URL(trimmed, dummyOrigin);
      if (parsed.origin !== dummyOrigin) {
        return safeFallback;
      }

      // Revalidar después de la normalización de URL (bloquea '/.//host', '/..//host', etc.)
      if (
        !SAFE_RELATIVE_PATH_REGEX.test(parsed.pathname) ||
        parsed.pathname.includes('\\') ||
        parsed.pathname === '/auth' ||
        parsed.pathname.startsWith('/auth/')
      ) {
        return safeFallback;
      }

      const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      // Doble verificación de que el resultado final sigue resolviendo al mismo origen
      if (new URL(normalized, dummyOrigin).origin !== dummyOrigin) {
        return safeFallback;
      }

      return normalized;
    } catch {
      return safeFallback;
    }
  },
} as const;
