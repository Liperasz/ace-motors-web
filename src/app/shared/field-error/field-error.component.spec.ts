import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { FieldErrorComponent } from './field-error.component';

@Component({
  imports: [FieldErrorComponent],
  template: `<am-field-error [control]="control" error="required" text="Campo obrigatório." />`,
})
class HostComponent {
  readonly control = new FormControl('', Validators.required);
}

describe('FieldErrorComponent', () => {
  it('shows the text only once the control is touched or dirty and has the error', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    const control = fixture.componentInstance.control;
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).not.toContain('Campo obrigatório.');

    control.markAsTouched();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Campo obrigatório.');

    control.setValue('x');
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).not.toContain('Campo obrigatório.');
  });
});
