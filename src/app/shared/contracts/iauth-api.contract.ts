import type { HttpResponse } from '@angular/common/http';
import type { Observable } from 'rxjs';
import type {
  AcceptTermsRequestContract,
  AcceptTermsResponseContract,
  InitiateLoginRequestContract,
  InitiateLoginResponseContract,
  ResendOtpRequestContract,
  VerifyOtpRequestContract,
  VerifyOtpResponseContract,
} from '../../features/auth/contracts/auth-api.contract';

export type IAuthApi = {
  readonly initiateLogin: (
    payload: InitiateLoginRequestContract,
  ) => Observable<InitiateLoginResponseContract>;

  readonly verifyOtp: (
    payload: VerifyOtpRequestContract,
  ) => Observable<HttpResponse<VerifyOtpResponseContract>>;

  readonly acceptTerms: (
    payload: AcceptTermsRequestContract,
  ) => Observable<HttpResponse<AcceptTermsResponseContract>>;

  readonly resendOtp: (
    payload: ResendOtpRequestContract,
  ) => Observable<InitiateLoginResponseContract>;

  readonly logout: () => Observable<void>;
};
