import type { HttpInterceptorFn } from '@angular/common/http';

/** Production replacement: never simulate authentication in a deployable build. */
export const mockAuthBackendInterceptor: HttpInterceptorFn = (req, next) => next(req);
