import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';
import { IAuthApi } from '../../../shared/contracts/iauth-api.contract';
import type {
  InitiateLoginRequestContract,
  InitiateLoginResponseContract,
  VerifyOtpRequestContract,
  VerifyOtpResponseContract,
  ResendOtpRequestContract,
} from '../contracts/auth-api.contract';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Service()
export class AuthApiService implements IAuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  initiateLogin(payload: InitiateLoginRequestContract): Observable<InitiateLoginResponseContract> {
    const url = `${this.baseUrl}/login/initiate`;
    return this.http.post<InitiateLoginResponseContract>(url, payload, { withCredentials: true });
  }
  verifyOtp(payload: VerifyOtpRequestContract): Observable<VerifyOtpResponseContract> {
    const url = `${this.baseUrl}/login/verify-otp`;
    return this.http.post<VerifyOtpResponseContract>(url, payload, { withCredentials: true });
  }
  resendOtp(payload: ResendOtpRequestContract): Observable<InitiateLoginResponseContract> {
    const url = `${this.baseUrl}/login/resend-otp`;
    return this.http.post<InitiateLoginResponseContract>(url, payload, { withCredentials: true });
  }
  logout(): Observable<void> {
    const url = `${this.baseUrl}/logout`;
    return this.http.post<void>(url, {}, { withCredentials: true });
  }
}
