import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { apiUrl } from '../api/api-url';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { fakeJwt } from './auth.service.spec';

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'entrar', children: [] }]),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  async function signIn(): Promise<void> {
    const refreshPromise = authService.refresh();

    httpMock
      .expectOne(apiUrl('/oauth/token'))
      .flush({ access_token: 'old-token', token_type: 'bearer' });
    await refreshPromise;
  }

  it('retries a 401 once with the refreshed token', async () => {
    await signIn();

    let result: unknown;

    http.get(apiUrl('/api/orders')).subscribe((value) => (result = value));

    const first = httpMock.expectOne(apiUrl('/api/orders'));

    expect(first.request.headers.get('Authorization')).toBe('Bearer old-token');

    first.flush({}, { status: 401, statusText: 'Unauthorized' });
    await settle();

    httpMock
      .expectOne(apiUrl('/oauth/token'))
      .flush({ access_token: 'new-token', token_type: 'bearer' });
    await settle();

    const retry = httpMock.expectOne(apiUrl('/api/orders'));

    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');

    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
  });

  it('redirects to the login page when the refresh fails', async () => {
    await signIn();

    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let failed = false;

    http.get(apiUrl('/api/orders')).subscribe({ error: () => (failed = true) });

    httpMock
      .expectOne(apiUrl('/api/orders'))
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    await settle();

    httpMock
      .expectOne(apiUrl('/oauth/token'))
      .flush({}, { status: 400, statusText: 'Bad Request' });
    await settle();

    expect(failed).toBe(true);
    expect(authService.isLoggedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/entrar'], {
      queryParams: { redirect: router.url },
    });
  });

  it('does not refresh a 401 on a request sent without a token', async () => {
    http.get(apiUrl('/api/products')).subscribe({ error: () => undefined });

    httpMock
      .expectOne(apiUrl('/api/products'))
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    await settle();

    httpMock.expectNone(apiUrl('/oauth/token'));
  });

  it('does not refresh a 403', async () => {
    await signIn();

    http.get(apiUrl('/api/admin')).subscribe({ error: () => undefined });

    httpMock.expectOne(apiUrl('/api/admin')).flush({}, { status: 403, statusText: 'Forbidden' });
    await settle();

    httpMock.expectNone(apiUrl('/oauth/token'));
  });

  it('does not attach the token to foreign urls', async () => {
    await signIn();

    http.get('https://other.example/data').subscribe();

    const request = httpMock.expectOne('https://other.example/data');

    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
  });
});
