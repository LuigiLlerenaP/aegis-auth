import type { LockoutState, OtpChallengeState } from '../../features/auth/models/auth-flow.model';

export interface IAuthFlow {
  submitCredentials(input: SubmitCredentialsInput): Promise<void>;
  verifyOtpCode(otpCode: string): Promise<void>;
  resendOtpCode(): Promise<void>;
  returnToCredentialsStep(): Promise<void>;
  clearError(): void;
  resetFlow(): void;
}

export type SubmitCredentialsInput = {
  email: string;
  cardDigits: string;
  honeypotValue: string;
  clientFillDurationMs: number;
};

export type AuthFlowState = {
  isLoading: boolean;
  errorMessage: string | null;
  otpChallenge: OtpChallengeState | null;
  lockout: LockoutState | null;
  resendSecondsLeft: number;
};
