import { inject, Service } from '@angular/core';
import { HttpClient, type HttpResponse } from '@angular/common/http';
import type { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { IAuthApi } from '../../../shared/contracts/iauth-api.contract';
import {
  AUTH_API_ENDPOINTS,
  type AcceptTermsRequestContract,
  type AcceptTermsResponseContract,
  type InitiateLoginRequestContract,
  type InitiateLoginResponseContract,
  type ResendOtpRequestContract,
  type VerifyOtpRequestContract,
  type VerifyOtpResponseContract,
} from '../contracts/auth-api.contract';

@Service()
export class AuthApiService implements IAuthApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  initiateLogin(payload: InitiateLoginRequestContract): Observable<InitiateLoginResponseContract> {
    return this.http.post<InitiateLoginResponseContract>(
      `${this.apiUrl}${AUTH_API_ENDPOINTS.initiateLogin}`,
      payload,
      { withCredentials: true },
    );
  }

  verifyOtp(
    payload: VerifyOtpRequestContract,
  ): Observable<HttpResponse<VerifyOtpResponseContract>> {
    return this.http.post<VerifyOtpResponseContract>(
      `${this.apiUrl}${AUTH_API_ENDPOINTS.verifyOtp}`,
      payload,
      { withCredentials: true, observe: 'response' },
    );
  }

  acceptTerms(
    payload: AcceptTermsRequestContract,
  ): Observable<HttpResponse<AcceptTermsResponseContract>> {
    return this.http.post<AcceptTermsResponseContract>(
      `${this.apiUrl}${AUTH_API_ENDPOINTS.acceptTerms}`,
      payload,
      { withCredentials: true, observe: 'response' },
    );
  }

  resendOtp(payload: ResendOtpRequestContract): Observable<InitiateLoginResponseContract> {
    return this.http.post<InitiateLoginResponseContract>(
      `${this.apiUrl}${AUTH_API_ENDPOINTS.resendOtp}`,
      payload,
      { withCredentials: true },
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}${AUTH_API_ENDPOINTS.logout}`,
      {},
      { withCredentials: true },
    );
  }
}
