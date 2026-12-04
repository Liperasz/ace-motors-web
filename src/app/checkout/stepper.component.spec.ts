import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StepperComponent } from './stepper.component';

@Component({
  imports: [StepperComponent],
  template: `<am-stepper [steps]="steps" [current]="current" />`,
})
class HostComponent {
  readonly steps = ['Endereço', 'Cupom', 'Revisão', 'Pagamento'];
  current = 2;
}

describe('StepperComponent', () => {
  it('marks only the current step with aria-current and checks the done ones', async () => {
    const fixture = TestBed.createComponent(HostComponent);

    await fixture.whenStable();

    const items = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('li'));
    const currentItems = items.filter((item) => item.getAttribute('aria-current') === 'step');

    expect(items.length).toBe(4);
    expect(currentItems.length).toBe(1);
    expect(currentItems[0].textContent).toContain('Revisão');
    expect(items[0].querySelector('.stepper__check')).not.toBeNull();
    expect(items[1].querySelector('.stepper__check')).not.toBeNull();
    expect(items[2].querySelector('.stepper__check')).toBeNull();
    expect(items[3].querySelector('.stepper__check')).toBeNull();
  });
});
