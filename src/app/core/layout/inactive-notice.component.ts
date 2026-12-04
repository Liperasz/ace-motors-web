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
          class="button button--ghost notice__button"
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
    // faixa azul logo abaixo do cabeçalho, com um feixe fraco no centro
    .notice {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--space-xs) var(--space-l);
      padding: var(--space-xs) var(--gutter);
      border-bottom: 1px solid var(--hairline);
      background: radial-gradient(40% 140% at 50% 0%, var(--beam), transparent 70%), var(--deep);
      animation: notice-in var(--dur-3) var(--ease-out) both;
    }

    @keyframes notice-in {
      from {
        opacity: 0;
        transform: translateY(-0.5rem);
      }
    }

    .notice__text {
      margin: 0;
      text-align: center;
    }

    .notice__button {
      min-height: 2.5rem;
      padding: 0 1.5rem;
      font-size: var(--step--1);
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
