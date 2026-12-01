import type {
  InitiateLoginResponseContract,
  VerifyOtpResponseContract,
} from '../contracts/auth-api.contract';
import type { OtpChallengeState } from '../models/auth-flow.model';
import { AuthSession } from '../models/session.model';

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
    const challengeExpiresAtEpochMs = nowEpochMs + contract.otpExpiresInSeconds * 1000; // el calculo para saebr cuando expira el reto OTP
    return {
      rawEmail: normalizedEmail,
      challengeId: contract.challengeId,
      maskedEmail: contract.maskedEmail,
      remainingAttempts: contract.maxAttempts,
      expiresAtEpochMs: challengeExpiresAtEpochMs,
    };
  },

  /**
   * Convierte la respuesta HTTP del Paso 2 (Contract) a la sesión activa con JWT (Model)
   */
  toAuthSession(contract: VerifyOtpResponseContract, nowEpochMs: number = Date.now()): AuthSession {
    const accessTokenExpiresAtEpochMs = nowEpochMs + contract.expiresInSeconds * 1000; // duracion del token
    return {
      accessToken: contract.accessToken,
      expiresAtEpochMs: accessTokenExpiresAtEpochMs,
      user: {
        id: contract.user.id,
        email: contract.user.email,
        fullName: contract.user.fullName,
        roles: contract.user.roles,
      },
    };
  },
} as const;
