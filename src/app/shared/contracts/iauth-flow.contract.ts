import type { Signal } from '@angular/core';
import type {
  LockoutState,
  OtpChallengeState,
  PendingTermsState,
} from '../../features/auth/models/auth-flow.model';

export type AuthFlowState = {
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly returnUrl: string | null;
  readonly otpChallenge: OtpChallengeState | null;
  readonly pendingTerms: PendingTermsState | null;
  readonly lockout: LockoutState | null;
  readonly resendSecondsLeft: number;
};

export type SubmitCredentialsInput = {
  readonly email: string;
  readonly cardDigits: string;
  readonly honeypotValue: string;
  readonly clientFillDurationMs: number;
};

export const INITIAL_AUTH_FLOW_STATE: AuthFlowState = {
  isLoading: false,
  errorMessage: null,
  returnUrl: null,
  otpChallenge: null,
  pendingTerms: null,
  lockout: null,
  resendSecondsLeft: 0,
} as const;

export type IAuthFlow = {
  readonly state: Signal<AuthFlowState>;
  readonly isLoading: Signal<boolean>;
  readonly errorMessage: Signal<string | null>;
  readonly returnUrl: Signal<string | null>;
  readonly otpChallenge: Signal<OtpChallengeState | null>;
  readonly pendingTerms: Signal<PendingTermsState | null>;
  readonly lockout: Signal<LockoutState | null>;
  readonly resendSecondsLeft: Signal<number>;
  readonly hasActiveChallenge: Signal<boolean>;
  readonly hasPendingTerms: Signal<boolean>;
  readonly canResendOtp: Signal<boolean>;

  readonly initReturnUrl: (rawUrl: string | null | undefined) => void;
  readonly submitCredentials: (input: SubmitCredentialsInput) => Promise<void>;
  readonly verifyOtpCode: (otpCode: string) => Promise<void>;
  readonly acceptTerms: () => Promise<void>;
  readonly resendOtpCode: () => Promise<void>;
  readonly logout: () => Promise<boolean>;
  readonly returnToCredentialsStep: () => Promise<void>;
  readonly clearError: () => void;
  readonly resetFlow: (preserveReturnUrl?: boolean) => void;
};
