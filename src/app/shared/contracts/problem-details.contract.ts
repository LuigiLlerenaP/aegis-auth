export type ErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'INVALID_OTP'
  | 'OTP_EXPIRED'
  | 'ACCOUNT_LOCKED'
  | 'RATE_LIMITED'
  | 'BOT_DETECTED';

export type ProblemDetailsContract = {
  readonly type?: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance?: string;
  readonly errorCode?: ErrorCode;
  readonly remainingAttempts?: number;
  readonly retryAfterSeconds?: number;
};
