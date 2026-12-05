import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

describe('unsavedChangesGuard', () => {
  const ask = vi.fn();

  beforeEach(() => {
    ask.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: ConfirmService, useValue: { ask } }] });
  });

  function run(dirty: boolean) {
    const component: HasUnsavedChanges = { hasUnsavedChanges: () => dirty };

    return TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        component,
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
  }

  it('lets the navigation go when nothing changed', () => {
    expect(run(false)).toBe(true);
    expect(ask).not.toHaveBeenCalled();
  });

  it('asks before discarding and follows the answer', async () => {
    ask.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    expect(await run(true)).toBe(false);
    expect(await run(true)).toBe(true);
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Descartar alterações?' }));
  });
});
