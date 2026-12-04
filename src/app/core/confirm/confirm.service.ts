import { Dialog } from '@angular/cdk/dialog';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmOptions } from './confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  /** Abre o diálogo de confirmação; resolve `false` ao cancelar, apertar Esc ou clicar no fundo. */
  async ask(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean, ConfirmOptions>(ConfirmDialogComponent, {
      data: options,
      backdropClass: 'confirm-backdrop',
      ariaLabel: options.title,
    });

    return (await firstValueFrom(ref.closed)) ?? false;
  }
}
