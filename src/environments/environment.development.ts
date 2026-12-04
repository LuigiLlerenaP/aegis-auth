export const environment = {
  production: false,
  apiUrl: '/api',
  recaptchaSiteKey: '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI', // SiteKey oficial de pruebas de Google reCAPTCHA
  useMockAuthBackend: true,
  useNativeFormPostOnOtpVerify: false,
  defaultReturnUrl: '/dashboard',
  security: {
    minHumanFillTimeMs: 700,
    otpLength: 6,
    cardDigitsLength: 6,
  },
} as const;
