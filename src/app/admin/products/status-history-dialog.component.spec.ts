import { Dialog } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import {
  StatusHistoryDialogComponent,
  StatusHistoryDialogData,
} from './status-history-dialog.component';

describe('StatusHistoryDialogComponent', () => {
  const data: StatusHistoryDialogData = {
    title: 'Histórico de status',
    labels: { ACTIVE: 'Ativo', INACTIVE: 'Inativo' },
    changes: [
      {
        previousStatus: null,
        newStatus: 'ACTIVE',
        changedByName: null,
        notes: null,
        updateTime: '2026-01-01T10:00:00Z',
      },
      {
        previousStatus: 'ACTIVE',
        newStatus: 'INACTIVE',
        changedByName: 'Ana Souza',
        notes: 'Fora de linha',
        updateTime: '2026-03-01T10:00:00Z',
      },
    ],
  };

  afterEach(() => {
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  function open(value: StatusHistoryDialogData): HTMLElement {
    TestBed.inject(Dialog).open(StatusHistoryDialogComponent, { data: value });
    TestBed.tick();

    return document.querySelector('am-status-history-dialog')!;
  }

  it('lists the changes newest first with the author and the notes', () => {
    const items = open(data).querySelectorAll('li');

    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Ativo → Inativo');
    expect(items[0].textContent).toContain('por Ana Souza');
    expect(items[0].textContent).toContain('Fora de linha');
    expect(items[1].textContent).toContain('Ativo');
    expect(items[1].textContent).not.toContain('por');
  });

  it('shows a message when there are no changes', () => {
    const element = open({ ...data, changes: [] });

    expect(element.textContent).toContain('Nenhuma mudança registrada.');
  });
});
