import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiUrl } from '../api/api-url';
import { AuthService } from './auth.service';

function withBearer(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function needsToken(request: HttpRequest<unknown>): boolean {
  return request.url.startsWith(environment.apiUrl) && !request.url.startsWith(apiUrl('/oauth/'));
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.accessToken();

  if (!token || !needsToken(request)) {
    return next(request);
  }

  return next(withBearer(request, token)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      // tenta renovar uma única vez; se falhar, encerra a sessão e volta ao login
      return from(authService.refresh()).pipe(
        switchMap((renewed) => {
          const newToken = authService.accessToken();

          if (renewed && newToken) {
            return next(withBearer(request, newToken));
          }

          authService.clearSession();
          router.navigate(['/entrar'], { queryParams: { redirect: router.url } });

          return throwError(() => error);
        }),
      );
    }),
  );
};
