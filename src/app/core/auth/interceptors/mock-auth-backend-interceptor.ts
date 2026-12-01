import type { HttpInterceptorFn } from '@angular/common/http';

export const mockAuthBackendInterceptorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};
