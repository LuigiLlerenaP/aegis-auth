import { Observable } from 'rxjs';
import type {
  InitiateLoginRequestContract,
  InitiateLoginResponseContract,
  ResendOtpRequestContract,
  VerifyOtpRequestContract,
  VerifyOtpResponseContract,
} from '../../features/auth/contracts/auth-api.contract';

export interface IAuthApi {
  initiateLogin(payload: InitiateLoginRequestContract): Observable<InitiateLoginResponseContract>;

  verifyOtp(payload: VerifyOtpRequestContract): Observable<VerifyOtpResponseContract>;

  resendOtp(payload: ResendOtpRequestContract): Observable<InitiateLoginResponseContract>;

  logout(): Observable<void>;
}
