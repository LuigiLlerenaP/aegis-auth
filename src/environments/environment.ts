export const environment = {
  production: true,
  apiUrl: '/api',
  recaptchaSiteKey: 'REEMPLAZAR_CON_SITE_KEY_PRODUCCION',
  useMockAuthBackend: false,
  security: {
    minHumanFillTimeMs: 700,
    otpLength: 6,
    cardDigitsLength: 6,
  },
} as const;
