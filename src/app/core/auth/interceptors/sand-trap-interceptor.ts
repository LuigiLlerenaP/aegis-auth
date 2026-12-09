import type { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { isApiRequest } from '../utils/api-request.utils';

/**
 * Estampa telemetría anti-bot y trazabilidad únicamente en peticiones dirigidas a nuestra API:
 * - X-Request-Correlation-Id: correlaciona logs entre frontend y backend.
 * - X-Client-Timestamp: permite detectar desfases de reloj o replay automatizado.
 * - X-Client-Timezone: señal de contexto para análisis antifraude.
 */
export const sandTrapInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(req.url, environment.apiUrl)) {
    return next(req);
  }

  const correlationId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const tracedReq = req.clone({
    setHeaders: {
      'X-Request-Correlation-Id': correlationId,
      'X-Client-Timestamp': Date.now().toString(),
      'X-Client-Timezone': timezone,
    },
  });

  return next(tracedReq);
};
