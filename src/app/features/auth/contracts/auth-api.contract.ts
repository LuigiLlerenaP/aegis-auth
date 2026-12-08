export const AUTH_API_ENDPOINTS = {
  session: '/auth/session',
  initiateLogin: '/auth/initiate',
  verifyOtp: '/auth/verify-otp',
  resendOtp: '/auth/resend-otp',
  acceptTerms: '/auth/accept-terms',
  logout: '/auth/logout',
} as const;

export type SessionResponseContract = {
  readonly isAuthenticated: boolean;
  readonly email: string | null;
};

export const PUBLIC_AUTH_API_ENDPOINTS: readonly string[] = [
  AUTH_API_ENDPOINTS.session,
  AUTH_API_ENDPOINTS.initiateLogin,
  AUTH_API_ENDPOINTS.verifyOtp,
  AUTH_API_ENDPOINTS.resendOtp,
  AUTH_API_ENDPOINTS.acceptTerms,
] as const;

/**
 * PASO 1 (Request): Correo + 6 dígitos de tarjeta + reCAPTCHA + Trampa de Arena + ReturnUrl de YARP/OpenIddict
 */
export type InitiateLoginRequestContract = {
  readonly email: string;
  readonly cardDigits: string;
  readonly recaptchaToken: string;
  readonly honeypotValue: string;
  readonly clientFillDurationMs: number;
  readonly returnUrl: string | null;
};

/**
 * PASO 1 (Response): Reto OTP creado por ASP.NET Core Identity
 */
export type InitiateLoginResponseContract = {
  readonly challengeId: string;
  readonly maskedEmail: string;
  readonly otpExpiresInSeconds: number;
  readonly resendCooldownSeconds: number;
  readonly maxAttempts: number;
};

/**
 * PASO 2 (Request): Validación del código OTP de 6 dígitos + ReturnUrl
 */
export type VerifyOtpRequestContract = {
  readonly challengeId: string;
  readonly otpCode: string;
  readonly recaptchaToken: string;
  readonly returnUrl: string | null;
};

/**
 * PASO 2 (Response): Redirect interno o exigencia de aceptación de Términos y Condiciones
 */
export type VerifyOtpResponseContract = {
  readonly requiresTermsAcceptance: boolean;
  readonly termsVersion?: string;
  readonly redirectUrl: string | null;
};

/**
 * PASO FINAL (Request): Aceptación del contrato digital y política de privacidad
 */
export type AcceptTermsRequestContract = {
  readonly challengeId: string;
  readonly termsVersion: string;
  readonly accepted: boolean;
  readonly returnUrl: string | null;
};

/**
 * PASO FINAL (Response): Redirect interno seguro hacia OpenIddict/YARP
 */
export type AcceptTermsResponseContract = {
  readonly redirectUrl: string;
};

/**
 * PASO REENVÍO (Request): Solicitar un nuevo OTP sobre el reto actual
 */
export type ResendOtpRequestContract = {
  readonly challengeId: string;
  readonly recaptchaToken: string;
};
