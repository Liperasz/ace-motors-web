import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmService } from '../../core/confirm/confirm.service';

/** Página que sabe dizer se há alterações ainda não salvas. */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** Pergunta antes de sair de um formulário com alterações não salvas. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }

  return inject(ConfirmService).ask({
    title: 'Descartar alterações?',
    message: 'As alterações que você fez não foram salvas e serão perdidas.',
    confirmLabel: 'Descartar',
    cancelLabel: 'Continuar editando',
    danger: true,
  });
};
