import type { HttpInterceptorFn } from '@angular/common/http';

export const sandTrapInterceptorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};
