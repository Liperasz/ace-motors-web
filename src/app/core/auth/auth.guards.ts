import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Profile } from './auth.models';

const FORBIDDEN_PATH = '/nao-autorizado';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/entrar'], { queryParams: { redirect: state.url } });
};

function userTypeGuard(userType: Profile['userType']): CanActivateFn {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
      return router.createUrlTree(['/entrar'], { queryParams: { redirect: state.url } });
    }

    if (authService.profile()?.userType === userType) {
      return true;
    }

    return router.createUrlTree([FORBIDDEN_PATH]);
  };
}

export const clientGuard: CanActivateFn = userTypeGuard('CLIENT');

export const adminGuard: CanActivateFn = userTypeGuard('ADMINISTRATOR');

/** Exige ao menos uma das permissões listadas em `data.roles` da rota. */
export const permissionGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const roles: string[] = route.data['roles'] ?? [];

  if (authService.hasPermission(...roles)) {
    return true;
  }

  return router.createUrlTree([FORBIDDEN_PATH]);
};

/** Exige todas as permissões listadas em `data.roles` da rota (ao contrário do `permissionGuard`). */
export const allPermissionsGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const roles: string[] = route.data['roles'] ?? [];

  // sem papéis configurados, nega (every em lista vazia seria true)
  if (roles.length > 0 && roles.every((role) => authService.hasPermission(role))) {
    return true;
  }

  return router.createUrlTree([FORBIDDEN_PATH]);
};
