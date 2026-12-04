import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ToastService } from '../toast/toast.service';
import { ErrorHandlerService } from './error-handler.service';

describe('ErrorHandlerService', () => {
  let service: ErrorHandlerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ErrorHandlerService);
  });

  it('returns every userMessage from a validation error list', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: [{ userMessage: 'Nome é obrigatório' }, { userMessage: 'E-mail inválido' }],
    });

    expect(service.messages(error)).toEqual(['Nome é obrigatório', 'E-mail inválido']);
  });

  it('returns the connection message when the backend is unreachable', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(service.messages(error)).toEqual([
      'Sem conexão com a Ace Motors. Tente novamente em instantes.',
    ]);
  });

  it('returns the permission message for a 403 without body', () => {
    const error = new HttpErrorResponse({ status: 403 });

    expect(service.messages(error)).toEqual(['Você não tem permissão para fazer isso.']);
  });

  it('returns the generic message for a 500 without list body', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(service.messages(error)).toEqual(['Algo deu errado do nosso lado. Tente novamente.']);
  });

  it('toasts the first message as an error', () => {
    const toastService = TestBed.inject(ToastService);
    const error = new HttpErrorResponse({
      status: 400,
      error: [{ userMessage: 'Nome é obrigatório' }, { userMessage: 'E-mail inválido' }],
    });

    service.handle(error);

    expect(toastService.toasts()).toEqual([
      { id: 1, message: 'Nome é obrigatório', kind: 'error' },
    ]);
  });
});
