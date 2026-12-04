import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth/auth.service';
import { Profile } from '../core/auth/auth.models';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ToastService } from '../core/toast/toast.service';
import { ProfilePage } from './profile.page';
import { ProfileService } from './profile.service';

const CLIENT: Profile = {
  id: 1,
  name: 'Ana Souza',
  email: 'ana@example.com',
  userType: 'CLIENT',
  status: 'ACTIVE',
  deactivatedAt: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

describe('ProfilePage', () => {
  const profile = signal<Profile | null>(CLIENT);
  const profileService = {
    update: vi.fn(),
    changePassword: vi.fn(),
    deactivate: vi.fn(),
  };
  const authService = {
    profile,
    loadProfile: vi.fn(),
    logout: vi.fn(),
    clearSession: vi.fn(),
  };
  const confirmService = { ask: vi.fn() };
  const toastService = { show: vi.fn() };
  let element: HTMLElement;
  let router: Router;

  beforeEach(() => {
    vi.resetAllMocks();
    profile.set(CLIENT);
    authService.loadProfile.mockResolvedValue(CLIENT);
    authService.logout.mockResolvedValue(undefined);
    profileService.update.mockReturnValue(of(CLIENT));
    profileService.changePassword.mockReturnValue(of(undefined));
    profileService.deactivate.mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProfileService, useValue: profileService },
        { provide: AuthService, useValue: authService },
        { provide: ConfirmService, useValue: confirmService },
        { provide: ToastService, useValue: toastService },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  function render(): void {
    const fixture = TestBed.createComponent(ProfilePage);

    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  function type(selector: string, value: string): void {
    const input = element.querySelector<HTMLInputElement>(selector)!;

    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(formSelector: string): Promise<void> {
    element.querySelector<HTMLFormElement>(formSelector)!.dispatchEvent(new Event('submit'));
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('requires and sends the current password when the e-mail changes, then logs out', async () => {
    render();

    expect(element.querySelector('#profile-current-password')).toBeNull();

    type('#profile-email', 'nova@example.com');
    TestBed.tick();
    await submit('form[data-form="data"]');

    expect(profileService.update).not.toHaveBeenCalled();

    type('#profile-current-password', 'segredo123');
    await submit('form[data-form="data"]');

    expect(profileService.update).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'nova@example.com',
      currentPassword: 'segredo123',
    });
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar']);
    expect(toastService.show).toHaveBeenCalledWith(
      'E-mail alterado. Entre de novo com o endereço novo.',
    );
  });

  it('saves a name-only change without password and without logging out', async () => {
    render();

    type('#profile-name', 'Ana Maria');
    await submit('form[data-form="data"]');

    expect(profileService.update).toHaveBeenCalledWith({
      name: 'Ana Maria',
      email: 'ana@example.com',
    });
    expect(authService.logout).not.toHaveBeenCalled();
    expect(authService.loadProfile).toHaveBeenCalled();
    expect(toastService.show).toHaveBeenCalledWith('Dados atualizados.');
  });

  it('changes the password and logs out', async () => {
    render();

    type('#profile-old-password', 'antiga123');
    type('#profile-new-password', 'novasenha1');
    type('#profile-confirm-password', 'novasenha1');
    await submit('form[data-form="password"]');

    expect(profileService.changePassword).toHaveBeenCalledWith({
      currentPassword: 'antiga123',
      newPassword: 'novasenha1',
    });
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar']);
    expect(toastService.show).toHaveBeenCalledWith(
      'Senha alterada. Entre de novo com a senha nova.',
    );
  });

  it('does not change the password when the confirmation differs', async () => {
    render();

    type('#profile-old-password', 'antiga123');
    type('#profile-new-password', 'novasenha1');
    type('#profile-confirm-password', 'outrasenha1');
    await submit('form[data-form="password"]');

    expect(profileService.changePassword).not.toHaveBeenCalled();
  });

  it('asks for confirmation before deactivating', async () => {
    confirmService.ask.mockResolvedValue(false);
    render();

    element.querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    await new Promise((resolve) => setTimeout(resolve));

    expect(confirmService.ask).toHaveBeenCalledWith(
      expect.objectContaining({ confirmLabel: 'Desativar conta', danger: true }),
    );
    expect(profileService.deactivate).not.toHaveBeenCalled();

    confirmService.ask.mockResolvedValue(true);
    element.querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    await new Promise((resolve) => setTimeout(resolve));

    expect(profileService.deactivate).toHaveBeenCalled();
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
    expect(toastService.show).toHaveBeenCalledWith('Conta desativada. Sentiremos sua falta.');
  });

  it('shows the API message when deactivation is refused', async () => {
    confirmService.ask.mockResolvedValue(true);
    profileService.deactivate.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: [{ userMessage: 'Há pedidos em andamento.' }],
          }),
      ),
    );
    render();

    element.querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(element.textContent).toContain('Há pedidos em andamento.');
    expect(authService.logout).not.toHaveBeenCalled();
  });

  it('hides the deactivation panel for an administrator', () => {
    profile.set({ ...CLIENT, userType: 'ADMINISTRATOR' });
    render();

    expect(element.querySelector('[data-deactivate]')).toBeNull();
  });

  it('still clears the session and navigates when the logout request fails', async () => {
    authService.logout.mockRejectedValue(new Error('revoke failed'));
    render();

    type('#profile-old-password', 'antiga123');
    type('#profile-new-password', 'novasenha1');
    type('#profile-confirm-password', 'novasenha1');
    await submit('form[data-form="password"]');

    expect(authService.clearSession).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar']);
  });
});
