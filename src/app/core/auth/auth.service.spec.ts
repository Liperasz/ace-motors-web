import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { apiUrl } from '../api/api-url';
import { Profile } from './auth.models';
import { AuthService } from './auth.service';

const PROFILE: Profile = {
  id: 1,
  name: 'Ana',
  email: 'ana@email.com',
  userType: 'CLIENT',
  status: 'ACTIVE',
  deactivatedAt: null,
  createdAt: '2026-01-01T00:00:00',
  updatedAt: '2026-01-01T00:00:00',
};

export function fakeJwt(authorities: string[]): string {
  const payload = btoa(JSON.stringify({ authorities }));

  return `header.${payload}.signature`;
}

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('logs in with a form-encoded password grant and then loads the profile', async () => {
    const loginPromise = service.login('ana@email.com', 'senha12345');

    const tokenRequest = httpMock.expectOne(apiUrl('/oauth/token'));

    expect(tokenRequest.request.method).toBe('POST');
    expect(tokenRequest.request.body.toString()).toBe(
      'grant_type=password&username=ana%40email.com&password=senha12345',
    );
    expect(tokenRequest.request.withCredentials).toBe(true);
    expect(tokenRequest.request.headers.get('Authorization')).toBe(
      'Basic ' + btoa('angular:' + environment.clientSecret),
    );

    tokenRequest.flush({ access_token: fakeJwt(['ROLE_A']), token_type: 'bearer' });
    await settle();

    httpMock.expectOne(apiUrl('/me')).flush(PROFILE);

    expect(await loginPromise).toEqual(PROFILE);
    expect(service.isLoggedIn()).toBe(true);
    expect(service.authorities()).toEqual(['ROLE_A']);
    expect(service.hasPermission('ROLE_B', 'ROLE_A')).toBe(true);
    expect(service.hasPermission('ROLE_B')).toBe(false);
  });

  it('percent-encodes reserved characters of the password in the form body', async () => {
    const loginPromise = service.login('ana@email.com', 'a+b&c=d');

    const tokenRequest = httpMock.expectOne(apiUrl('/oauth/token'));

    expect(tokenRequest.request.body.toString()).toContain('password=a%2Bb%26c%3Dd');

    tokenRequest.flush({ access_token: fakeJwt([]), token_type: 'bearer' });
    await settle();

    httpMock.expectOne(apiUrl('/me')).flush(PROFILE);
    await loginPromise;
  });

  it('shares a single request between concurrent refresh calls', async () => {
    const first = service.refresh();
    const second = service.refresh();

    const requests = httpMock.match(apiUrl('/oauth/token'));

    expect(requests.length).toBe(1);
    expect(requests[0].request.body.toString()).toBe('grant_type=refresh_token');

    requests[0].flush({ access_token: fakeJwt([]), token_type: 'bearer' });

    expect(await first).toBe(true);
    expect(await second).toBe(true);
  });

  it('clears the session when the refresh is rejected', async () => {
    const refreshPromise = service.refresh();

    httpMock
      .expectOne(apiUrl('/oauth/token'))
      .flush({}, { status: 400, statusText: 'Bad Request' });

    expect(await refreshPromise).toBe(false);
    expect(service.isLoggedIn()).toBe(false);
  });

  it('revokes the refresh token and clears the state on logout', async () => {
    const refreshPromise = service.refresh();

    httpMock
      .expectOne(apiUrl('/oauth/token'))
      .flush({ access_token: fakeJwt([]), token_type: 'bearer' });
    await refreshPromise;

    const logoutPromise = service.logout();
    const revokeRequest = httpMock.expectOne(apiUrl('/oauth/revoke'));

    expect(revokeRequest.request.withCredentials).toBe(true);

    revokeRequest.flush(null, { status: 204, statusText: 'No Content' });
    await logoutPromise;

    expect(service.accessToken()).toBeNull();
    expect(service.profile()).toBeNull();
  });
});
