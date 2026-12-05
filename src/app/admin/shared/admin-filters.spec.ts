import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { readListQuery, writeListQuery } from './admin-filters';

describe('admin filters', () => {
  it('reads the page and keeps the other filters', () => {
    const route = {
      snapshot: { queryParamMap: convertToParamMap({ page: '3', name: 'ana', status: '' }) },
    } as unknown as ActivatedRoute;

    expect(readListQuery(route)).toEqual({ page: 3, name: 'ana' });
  });

  it('defaults to the first page', () => {
    const route = {
      snapshot: { queryParamMap: convertToParamMap({}) },
    } as unknown as ActivatedRoute;

    expect(readListQuery(route)).toEqual({ page: 0 });
  });

  it('drops empty values from the url', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    writeListQuery(router, { page: 0, name: '', status: 'PAID', other: 2 });

    expect(navigate).toHaveBeenCalledWith([], {
      queryParams: { status: 'PAID', other: 2 },
      replaceUrl: true,
    });
  });
});
