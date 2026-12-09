import { AuthMapper } from './auth.mapper';

describe('AuthMapper', () => {
  describe('sanitizeReturnUrl', () => {
    const fallback = '/dashboard';

    it('permite rutas internas relativas válidas con query params y hash', () => {
      expect(
        AuthMapper.sanitizeReturnUrl('/connect/authorize?client_id=aegis&state=xyz#frag', fallback),
      ).toBe('/connect/authorize?client_id=aegis&state=xyz#frag');
      expect(AuthMapper.sanitizeReturnUrl('/dashboard/settings', fallback)).toBe(
        '/dashboard/settings',
      );
    });

    it('bloquea intentos clásicos y por normalización de Open Redirect', () => {
      const maliciousInputs = [
        'https://example.com/phish',
        'http://example.com',
        '//example.com',
        '///example.com',
        '/\\example.com',
        '/.//example.com',
        '/..//example.com',
        '/a/..//example.com',
        '/a/..\\example.com',
        'javascript:alert(1)',
        '/\r\nLocation: https://example.com',
        '/\u0000//example.com',
      ];

      for (const candidate of maliciousInputs) {
        expect(AuthMapper.sanitizeReturnUrl(candidate, fallback)).toBe(fallback);
      }
    });

    it('evita bucles de redirección hacia rutas internas de /auth', () => {
      expect(AuthMapper.sanitizeReturnUrl('/auth', fallback)).toBe(fallback);
      expect(AuthMapper.sanitizeReturnUrl('/auth/credentials', fallback)).toBe(fallback);
      expect(AuthMapper.sanitizeReturnUrl('/auth/otp?foo=1', fallback)).toBe(fallback);
    });

    it('usa /dashboard si el fallback también es inválido', () => {
      expect(AuthMapper.sanitizeReturnUrl(null, '//example.com')).toBe('/dashboard');
      expect(AuthMapper.sanitizeReturnUrl('', 'https://example.com')).toBe('/dashboard');
    });
  });

  describe('toOtpChallengeState', () => {
    it('normaliza el correo y conserva maxAttempts del backend', () => {
      const state = AuthMapper.toOtpChallengeState(
        {
          challengeId: 'chg_1',
          maskedEmail: 'us***@aegis.dev',
          otpExpiresInSeconds: 180,
          resendCooldownSeconds: 45,
          maxAttempts: 5,
        },
        '  User@Aegis.DEV  ',
        1_000,
      );

      expect(state.rawEmail).toBe('user@aegis.dev');
      expect(state.maxAttempts).toBe(5);
      expect(state.remainingAttempts).toBe(5);
      expect(state.expiresAtEpochMs).toBe(181_000);
    });
  });
});
