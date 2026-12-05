import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Column, DataTableComponent } from './data-table.component';
import { CellDirective } from './cell.directive';

interface Row {
  id: number;
  name: string;
}

@Component({
  imports: [DataTableComponent, CellDirective],
  template: `
    <am-data-table
      [columns]="columns"
      [rows]="rows"
      [loading]="loading"
      [clickable]="clickable"
      emptyText="Nada por aqui."
      (rowClick)="clicked = $event"
    >
      <ng-template amCell="name" let-row>
        <strong class="custom">{{ row.name }}</strong>
        <button class="inner" type="button">Ação</button>
      </ng-template>
    </am-data-table>
  `,
})
class HostComponent {
  columns: Column<Row>[] = [
    { key: 'id', header: 'Código', cell: (row) => String(row.id) },
    { key: 'name', header: 'Nome', cell: (row) => row.name },
  ];
  rows: Row[] = [{ id: 1, name: 'Aurora' }];
  loading = false;
  clickable = true;
  clicked = null as Row | null;
}

describe('DataTableComponent', () => {
  it('renders headers, cells and the custom cell template', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('th').length).toBe(2);
    expect(element.querySelector('th')?.textContent).toContain('Código');
    expect(element.querySelector('tbody td')?.textContent).toContain('1');
    expect(element.querySelector('.custom')?.textContent).toContain('Aurora');
  });

  it('shows the empty text when there are no rows', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rows = [];
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Nada por aqui.');
  });

  it('emits rowClick on Enter and on click', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    const row: HTMLElement = fixture.nativeElement.querySelector('tbody tr');

    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(fixture.componentInstance.clicked?.id).toBe(1);

    const host = fixture.componentInstance;
    host.clicked = null;
    row.click();

    expect((host.clicked as Row | null)?.id).toBe(1);
  });

  it('ignores clicks and Enter on buttons inside a cell', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    const button: HTMLElement = fixture.nativeElement.querySelector('.inner');

    button.click();
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(fixture.componentInstance.clicked).toBeNull();
  });

  it('does not emit when the table is not clickable', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.clickable = false;
    await fixture.whenStable();

    const row: HTMLElement = fixture.nativeElement.querySelector('tbody tr');

    row.click();
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(fixture.componentInstance.clicked).toBeNull();
    expect(row.getAttribute('tabindex')).toBeNull();
  });
});
