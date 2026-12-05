import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PaginatorComponent } from './paginator.component';

@Component({
  imports: [PaginatorComponent],
  template: `<am-paginator [page]="page()" (pageChange)="changed = $event" />`,
})
class HostComponent {
  page = signal({ size: 25, number: 0, totalElements: 214, totalPages: 9 });
  changed: number | null = null;
}

describe('PaginatorComponent', () => {
  it('shows the position and emits the next page', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Página 1 de 9');
    expect(element.textContent).toContain('214 resultados');

    const next = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Próxima'),
    )!;
    next.click();

    expect(fixture.componentInstance.changed).toBe(1);
  });

  it('disables previous on the first page and hides itself with one page', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();

    const previous = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('Anterior'))!;

    expect(previous.disabled).toBe(true);

    fixture.componentInstance.page.set({ size: 25, number: 0, totalElements: 3, totalPages: 1 });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
