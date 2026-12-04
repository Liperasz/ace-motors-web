import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiError } from '../api/api.models';
import { ToastService } from '../toast/toast.service';

const CONNECTION_MESSAGE = 'Sem conexão com a Ace Motors. Tente novamente em instantes.';
const FORBIDDEN_MESSAGE = 'Você não tem permissão para fazer isso.';
const GENERIC_MESSAGE = 'Algo deu errado do nosso lado. Tente novamente.';

/** Transforma falhas HTTP e desconhecidas em mensagens e avisos para a pessoa usuária. */
@Injectable({ providedIn: 'root' })
export class ErrorHandlerService {
  private readonly toastService = inject(ToastService);

  messages(error: unknown): string[] {
    if (!(error instanceof HttpErrorResponse)) {
      return [GENERIC_MESSAGE];
    }

    const apiMessages = this.apiMessages(error.error);

    if (apiMessages.length > 0) {
      return apiMessages;
    }

    return [this.statusMessage(error.status)];
  }

  handle(error: unknown): void {
    const [firstMessage] = this.messages(error);

    this.toastService.show(firstMessage, 'error');
  }

  private apiMessages(body: unknown): string[] {
    if (!Array.isArray(body)) {
      return [];
    }

    return (body as Partial<ApiError>[])
      .map((apiError) => apiError?.userMessage)
      .filter((message): message is string => typeof message === 'string');
  }

  private statusMessage(status: number): string {
    if (status === 0) {
      return CONNECTION_MESSAGE;
    }

    if (status === 403) {
      return FORBIDDEN_MESSAGE;
    }

    return GENERIC_MESSAGE;
  }
}
