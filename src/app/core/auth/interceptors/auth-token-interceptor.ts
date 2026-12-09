import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AUTH_API_ENDPOINTS,
  PUBLIC_AUTH_API_ENDPOINTS,
} from '../../../features/auth/contracts/auth-api.contract';
import { SessionStoreService } from '../services/session-store.service';
import { isApiEndpoint, isApiRequest } from '../utils/api-request.utils';

const XSRF_COOKIE_NAME = 'XSRF-TOKEN';
const XSRF_HEADER_NAME = 'X-XSRF-TOKEN';
const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

export function readXsrfTokenCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }

  const cookies = document.cookie.split(';');
  for (const rawCookie of cookies) {
    const [rawName, ...rawValueParts] = rawCookie.trim().split('=');
    if (rawName === XSRF_COOKIE_NAME) {
      const joined = rawValueParts.join('=');
      try {
        return decodeURIComponent(joined);
      } catch {
        return joined;
      }
    }
  }
  return null;
}

/**
 * Interceptor de credenciales por Cookies HttpOnly + Antiforgery CSRF (.NET).
 * Clona peticiones hacia nuestra API con withCredentials: true y adjunta X-XSRF-TOKEN
 * cuando la cookie XSRF-TOKEN emitida por ASP.NET Core está presente.
 */
export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(req.url, environment.apiUrl)) {
    return next(req);
  }

  const sessionStore = inject(SessionStoreService);
  const router = inject(Router);

  const isPublicAuthEndpoint = PUBLIC_AUTH_API_ENDPOINTS.some((endpoint) =>
    isApiEndpoint(req.url, environment.apiUrl, endpoint),
  );
  const isLogoutEndpoint = isApiEndpoint(req.url, environment.apiUrl, AUTH_API_ENDPOINTS.logout);

  const isStateChangingRequest = !SAFE_HTTP_METHODS.has(req.method.toUpperCase());
  const xsrfToken = isStateChangingRequest ? readXsrfTokenCookie() : null;
  const credentialedReq =
    xsrfToken && !req.headers.has(XSRF_HEADER_NAME)
      ? req.clone({
          withCredentials: true,
          setHeaders: {
            [XSRF_HEADER_NAME]: xsrfToken,
          },
        })
      : req.clone({ withCredentials: true });

  return next(credentialedReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isPublicAuthEndpoint &&
        !isLogoutEndpoint
      ) {
        sessionStore.clearSession();
        if (!router.url.startsWith('/auth')) {
          const currentUrl = router.url;
          const shouldIncludeReturnUrl =
            currentUrl.startsWith('/') &&
            currentUrl !== '/' &&
            currentUrl !== environment.defaultReturnUrl;

          void router.navigate(['/auth/credentials'], {
            queryParams: shouldIncludeReturnUrl ? { returnUrl: currentUrl } : undefined,
          });
        }
      }
      return throwError(() => error);
    }),
  );
};
