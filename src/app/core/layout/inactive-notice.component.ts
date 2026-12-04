import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from '../../account/profile.service';
import { AuthService } from '../auth/auth.service';
import { ErrorHandlerService } from '../errors/error-handler.service';
import { ToastService } from '../toast/toast.service';

/** Faixa que avisa que a conta está desativada e oferece a reativação. */
@Component({
  selector: 'am-inactive-notice',
  template: `
    @if (inactive()) {
      <div class="notice" role="status">
        <p class="notice__text">Sua conta está desativada. Reative para continuar comprando.</p>
        <button
          class="button button--ghost"
          type="button"
          [disabled]="busy()"
          (click)="reactivate()"
        >
          Reativar
        </button>
      </div>
    }
  `,
  styles: `
    .notice {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 0.75rem clamp(1rem, 4vw, 3rem);
      background: var(--deep);
    }

    .notice__text {
      margin: 0;
    }
  `,
})
export class InactiveNoticeComponent {
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly busy = signal(false);
  protected readonly inactive = computed(() => this.authService.profile()?.status === 'INACTIVE');

  protected async reactivate(): Promise<void> {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    try {
      await firstValueFrom(this.profileService.reactivate());
      await this.authService.loadProfile();

      this.toastService.show('Conta reativada. Bom ter você de volta.');
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.busy.set(false);
    }
  }
}
