export const environment = {
  production: false,
  apiUrl: 'https://localhost:7150/api',
  recaptchaSiteKey: '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI', // SiteKey oficial de pruebas de Google reCAPTCHA (siempre pasa en localhost)
  useMockAuthBackend: true,
  security: {
    minHumanFillTimeMs: 700,
    otpLength: 6,
    cardDigitsLength: 6,
  },
} as const;
