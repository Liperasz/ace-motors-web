import { EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';
import { AuthService } from './auth.service';

/** Restaura a sessão ao abrir o app, sem nunca impedir a inicialização. */
export function provideAuthInitializer(): EnvironmentProviders {
  return provideAppInitializer(async () => {
    const authService = inject(AuthService);

    try {
      if (await authService.refresh()) {
        await authService.loadProfile();
      }
    } catch {
      authService.clearSession();
    }
  });
}
