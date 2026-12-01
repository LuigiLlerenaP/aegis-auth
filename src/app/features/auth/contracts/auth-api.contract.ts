/**
 * PASO 1 (Request): Correo + 6 dígitos de tarjeta + reCAPTCHA + Trampa de Arena
 */
export type InitiateLoginRequestContract = {
  readonly email: string;
  readonly cardDigits: string;
  readonly recaptchaToken: string;
  readonly honeypotValue: string;
  readonly clientFillDurationMs: number;
};

/**
 * PASO 1 (Response): Reto OTP creado por .NET Identity
 */
export type InitiateLoginResponseContract = {
  readonly challengeId: string;
  readonly maskedEmail: string;
  readonly otpExpiresInSeconds: number;
  readonly resendCooldownSeconds: number;
  readonly maxAttempts: number;
};

/**
 * PASO 2 (Request): Validación del código OTP de 6 dígitos
 */
export type VerifyOtpRequestContract = {
  readonly challengeId: string;
  readonly otpCode: string;
  readonly recaptchaToken: string;
};

/**
 * PASO 2 (Response): Emisión del JWT (El Refresh Token viaja en Cookie HttpOnly)
 */
export type VerifyOtpResponseContract = {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
  readonly user: UserSessionProfileContract;
};

/**
 * PASO REENVÍO (Request): Solicitar un nuevo OTP sobre el reto actual
 */
export type ResendOtpRequestContract = {
  readonly challengeId: string;
  readonly recaptchaToken: string;
};

export type UserSessionProfileContract = {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly roles: readonly string[];
};
