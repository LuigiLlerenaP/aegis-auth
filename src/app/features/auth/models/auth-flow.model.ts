export type AuthFlowStep = 'credentials' | 'otp' | 'terms' | 'locked';

export type LockReason =
  | 'MAX_OTP_ATTEMPTS'
  | 'RATE_LIMITED'
  | 'SAND_TRAP_TRIGGERED'
  | 'ACCOUNT_LOCKED';

export type OtpChallengeState = {
  readonly rawEmail: string;
  readonly challengeId: string;
  readonly maskedEmail: string;
  readonly maxAttempts: number;
  readonly remainingAttempts: number;
  readonly expiresAtEpochMs: number;
};

export type PendingTermsState = {
  readonly challengeId: string;
  readonly termsVersion: string;
  readonly rawEmail: string;
};

export type LockoutState = {
  readonly reason: LockReason;
  readonly message: string;
  readonly unlockAtEpochMs: number;
};
