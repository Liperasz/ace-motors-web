import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray } from '@angular/forms';
import { createTemplateRow, TemplateEditorComponent } from './template-editor.component';

@Component({
  imports: [TemplateEditorComponent],
  template: '<am-template-editor [formArray]="labels" />',
})
class HostComponent {
  readonly labels = new FormArray([createTemplateRow('Motor'), createTemplateRow('Bateria')]);
}

describe('TemplateEditorComponent', () => {
  function setup() {
    const fixture = TestBed.createComponent(HostComponent);

    fixture.detectChanges();

    return {
      fixture,
      host: fixture.componentInstance,
      element: fixture.nativeElement as HTMLElement,
    };
  }

  const values = (host: HostComponent) => host.labels.getRawValue();

  it('shows one row per label', () => {
    const { element } = setup();

    expect(element.querySelectorAll('[data-row]').length).toBe(2);
  });

  it('adds a row and marks the array dirty', async () => {
    const { fixture, host, element } = setup();

    element.querySelector<HTMLButtonElement>('[data-add]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelectorAll('[data-row]').length).toBe(3);
    expect(host.labels.dirty).toBe(true);
  });

  it('moves a row down and up keeping the typed text', async () => {
    const { fixture, host, element } = setup();

    element.querySelector<HTMLButtonElement>('[data-down]')!.click();
    expect(values(host)).toEqual(['Bateria', 'Motor']);

    fixture.detectChanges();
    element.querySelectorAll<HTMLButtonElement>('[data-up]')[1].click();

    expect(values(host)).toEqual(['Motor', 'Bateria']);
  });

  it('removes a row', () => {
    const { host, element } = setup();

    element.querySelector<HTMLButtonElement>('[data-remove]')!.click();

    expect(values(host)).toEqual(['Bateria']);
  });

  it('blocks adding past 30 rows', async () => {
    const { fixture, host, element } = setup();

    while (host.labels.length < 30) {
      host.labels.push(createTemplateRow('x'));
    }
    fixture.detectChanges();

    expect(element.querySelector<HTMLButtonElement>('[data-add]')!.disabled).toBe(true);
  });
});
