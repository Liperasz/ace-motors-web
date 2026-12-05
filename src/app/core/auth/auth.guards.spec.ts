import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { Profile } from './auth.models';
import {
  adminGuard,
  allPermissionsGuard,
  authGuard,
  clientGuard,
  permissionGuard,
} from './auth.guards';
import { AuthService } from './auth.service';

function run(guard: typeof authGuard, data: Record<string, unknown> = {}, url = '/pedidos') {
  const route = { data } as unknown as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;

  return TestBed.runInInjectionContext(() => guard(route, state));
}

describe('auth guards', () => {
  const profile = signal<Profile | null>(null);
  const authorities = signal<string[]>([]);
  let router: Router;

  beforeEach(() => {
    profile.set(null);
    authorities.set([]);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            profile,
            isLoggedIn: () => profile() !== null,
            hasPermission: (...roles: string[]) =>
              roles.some((role) => authorities().includes(role)),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  function user(userType: Profile['userType']): void {
    profile.set({ userType } as Profile);
  }

  it('sends anonymous visitors to the login page keeping the target url', () => {
    const result = run(authGuard);

    expect(router.serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe(
      '/entrar?redirect=%2Fpedidos',
    );
  });

  it('lets a logged user through authGuard', () => {
    user('CLIENT');

    expect(run(authGuard)).toBe(true);
  });

  it('allows clientGuard only for clients', () => {
    user('CLIENT');
    expect(run(clientGuard)).toBe(true);

    user('ADMINISTRATOR');
    expect(router.serializeUrl(run(clientGuard) as ReturnType<Router['parseUrl']>)).toBe(
      '/nao-autorizado',
    );
  });

  it('allows adminGuard only for administrators', () => {
    user('ADMINISTRATOR');
    expect(run(adminGuard)).toBe(true);

    user('CLIENT');
    expect(router.serializeUrl(run(adminGuard) as ReturnType<Router['parseUrl']>)).toBe(
      '/nao-autorizado',
    );
  });

  it('allows permissionGuard only when the user has one of the route roles', () => {
    user('ADMINISTRATOR');
    const data = { roles: ['ROLE_REGISTER_PRODUCT'] };

    expect(router.serializeUrl(run(permissionGuard, data) as ReturnType<Router['parseUrl']>)).toBe(
      '/nao-autorizado',
    );

    authorities.set(['ROLE_REGISTER_PRODUCT']);

    expect(run(permissionGuard, data)).toBe(true);
  });

  it('allows allPermissionsGuard only when the user has every route role', () => {
    user('ADMINISTRATOR');
    const data = { roles: ['ROLE_SUPER_ADMINISTRATOR', 'ROLE_REGISTER_ADMINISTRATOR'] };

    authorities.set(['ROLE_SUPER_ADMINISTRATOR']);

    expect(
      router.serializeUrl(run(allPermissionsGuard, data) as ReturnType<Router['parseUrl']>),
    ).toBe('/nao-autorizado');

    authorities.set(['ROLE_SUPER_ADMINISTRATOR', 'ROLE_REGISTER_ADMINISTRATOR']);

    expect(run(allPermissionsGuard, data)).toBe(true);
  });

  it('denies allPermissionsGuard when the route has no roles', () => {
    user('ADMINISTRATOR');

    expect(
      router.serializeUrl(run(allPermissionsGuard, {}) as ReturnType<Router['parseUrl']>),
    ).toBe('/nao-autorizado');
    expect(
      router.serializeUrl(
        run(allPermissionsGuard, { roles: [] }) as ReturnType<Router['parseUrl']>,
      ),
    ).toBe('/nao-autorizado');
  });
});
