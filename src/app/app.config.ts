import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { sandTrapInterceptor } from './core/auth/interceptors/sand-trap-interceptor';
import { authTokenInterceptor } from './core/auth/interceptors/auth-token-interceptor';
import { mockAuthBackendInterceptor } from './core/auth/interceptors/mock-auth-backend-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        sandTrapInterceptor,
        authTokenInterceptor,
        ...(!environment.production && environment.useMockAuthBackend
          ? [mockAuthBackendInterceptor]
          : []),
      ]),
    ),
  ],
};
