import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray } from '@angular/forms';
import { createSpecRow, SpecEditorComponent, SpecRowGroup } from './spec-editor.component';

@Component({
  imports: [SpecEditorComponent],
  template: `<am-spec-editor [formArray]="specs" />`,
})
class HostComponent {
  readonly specs = new FormArray<SpecRowGroup>([]);
}

describe('SpecEditorComponent', () => {
  async function setup(rows: [string, string][] = []) {
    const fixture = TestBed.createComponent(HostComponent);
    const specs = fixture.componentInstance.specs;

    for (const [label, value] of rows) {
      specs.push(createSpecRow({ label, value }));
    }

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const click = async (selector: string, index = 0) => {
      element.querySelectorAll<HTMLButtonElement>(selector)[index].click();
      await fixture.whenStable();
    };

    return { fixture, specs, element, click };
  }

  it('adds and removes rows and marks the array dirty', async () => {
    const { specs, element, click } = await setup([['Motor', '1000 W']]);

    await click('[data-add]');

    expect(specs.length).toBe(2);
    expect(element.querySelectorAll('[data-row]').length).toBe(2);
    expect(specs.dirty).toBe(true);

    await click('[data-remove]', 0);

    expect(specs.length).toBe(1);
  });

  it('moves a row up and down', async () => {
    const { specs, click } = await setup([
      ['A', '1'],
      ['B', '2'],
      ['C', '3'],
    ]);

    await click('[data-down]', 0);

    expect(specs.getRawValue().map((row) => row.label)).toEqual(['B', 'A', 'C']);

    await click('[data-up]', 2);

    expect(specs.getRawValue().map((row) => row.label)).toEqual(['B', 'C', 'A']);
  });

  it('refuses the 31st row and shows the limit message', async () => {
    const rows = Array.from({ length: 30 }, (_, index): [string, string] => [`L${index}`, 'v']);
    const { specs, element, click } = await setup(rows);

    expect(element.textContent).toContain('Limite de 30 linhas.');
    expect(element.querySelector<HTMLButtonElement>('[data-add]')!.disabled).toBe(true);

    await click('[data-add]');

    expect(specs.length).toBe(30);
  });

  it('validates the lengths and rows filled by half', async () => {
    const { specs } = await setup([['x'.repeat(61), 'ok']]);

    expect(specs.at(0).controls.label.hasError('maxlength')).toBe(true);

    specs.at(0).setValue({ label: 'Motor', value: '' });

    expect(specs.at(0).hasError('incomplete')).toBe(true);

    specs.at(0).setValue({ label: '', value: '' });

    expect(specs.at(0).valid).toBe(true);
  });
});
