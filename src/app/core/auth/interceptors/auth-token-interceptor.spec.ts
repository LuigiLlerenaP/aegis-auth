import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authTokenInterceptor } from './auth-token-interceptor';
import { SessionStoreService } from '../services/session-store.service';

describe('authTokenInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let sessionStore: SessionStoreService;
  let routerMock: { url: string; navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    document.cookie = 'XSRF-TOKEN=test-xsrf-token; path=/';
    routerMock = {
      url: '/dashboard/audit',
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authTokenInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    sessionStore = TestBed.inject(SessionStoreService);
  });

  afterEach(() => {
    httpMock.verify();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('adjunta X-XSRF-TOKEN y withCredentials solo en peticiones mutantes hacia la API', async () => {
    const postPromise = firstValueFrom(http.post('/api/auth/logout', {}));
    const postReq = httpMock.expectOne('/api/auth/logout');
    expect(postReq.request.withCredentials).toBe(true);
    expect(postReq.request.headers.get('X-XSRF-TOKEN')).toBe('test-xsrf-token');
    postReq.flush(null);
    await postPromise;
  });

  it('no envía X-XSRF-TOKEN en peticiones GET seguras hacia la API', async () => {
    const getPromise = firstValueFrom(http.get('/api/auth/session'));
    const getReq = httpMock.expectOne('/api/auth/session');
    expect(getReq.request.withCredentials).toBe(true);
    expect(getReq.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    getReq.flush({ isAuthenticated: false, email: null });
    await getPromise;
  });

  it('no adjunta credenciales ni XSRF a orígenes externos', async () => {
    const extPromise = firstValueFrom(http.post('https://external.example.com/api/data', {}));
    const extReq = httpMock.expectOne('https://external.example.com/api/data');
    expect(extReq.request.withCredentials).toBe(false);
    expect(extReq.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    extReq.flush({});
    await extPromise;
  });

  it('al recibir 401 en un recurso protegido limpia sesión y preserva returnUrl', async () => {
    sessionStore.markAuthenticated('user@aegis.dev');

    const reqPromise = firstValueFrom(http.get('/api/protected/profile')).catch((err) => err);
    const req = httpMock.expectOne('/api/protected/profile');
    req.flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    await reqPromise;
    expect(sessionStore.isAuthenticated()).toBe(false);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/auth/credentials'], {
      queryParams: { returnUrl: '/dashboard/audit' },
    });
  });
});
