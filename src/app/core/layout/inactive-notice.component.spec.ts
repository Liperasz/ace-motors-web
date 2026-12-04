import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { apiUrl } from '../api/api-url';
import { Profile } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../toast/toast.service';
import { InactiveNoticeComponent } from './inactive-notice.component';

describe('InactiveNoticeComponent', () => {
  const profile = signal<Partial<Profile> | null>(null);
  const loadProfile = vi.fn();
  const show = vi.fn();

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(InactiveNoticeComponent);

    fixture.detectChanges();

    return fixture.nativeElement;
  }

  beforeEach(() => {
    vi.resetAllMocks();
    loadProfile.mockResolvedValue({});
    profile.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { profile, loadProfile } },
        { provide: ToastService, useValue: { show } },
      ],
    });
  });

  it('renders nothing for an active account', () => {
    profile.set({ status: 'ACTIVE' });

    expect(render().textContent?.trim()).toBe('');
  });

  it('shows the notice for an inactive account and reactivates it', async () => {
    profile.set({ status: 'INACTIVE' });

    const element = render();

    expect(element.textContent).toContain(
      'Sua conta está desativada. Reative para continuar comprando.',
    );

    element.querySelector<HTMLButtonElement>('button')!.click();

    TestBed.inject(HttpTestingController).expectOne(apiUrl('/me/reactivate')).flush({});
    await new Promise((resolve) => setTimeout(resolve));

    expect(loadProfile).toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith('Conta reativada. Bom ter você de volta.');
  });
});
