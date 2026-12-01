export type AuthFlowStep = 'credentials' | 'otp' | 'locked';

export type LockReason = 'MAX_OTP_ATTEMPTS' | 'RATE_LIMITED' | 'SAND_TRAP_TRIGGERED';

export type OtpChallengeState = {
  readonly rawEmail: string;
  readonly challengeId: string;
  readonly maskedEmail: string;
  readonly remainingAttempts: number;
  readonly expiresAtEpochMs: number;
};

export type LockoutState = {
  readonly reason: LockReason;
  readonly message: string;
  readonly unlockAtEpochMs: number;
};
