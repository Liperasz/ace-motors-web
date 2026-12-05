import { firstValueFrom, of } from 'rxjs';
import { Page } from './api.models';
import { fetchAllPages } from './fetch-all-pages';

function pageOf(content: number[], number: number, totalPages: number): Page<number> {
  return { content, page: { size: 2, number, totalElements: 0, totalPages } };
}

describe('fetchAllPages', () => {
  it('requests every page in order and joins the content', async () => {
    const pages = [pageOf([1, 2], 0, 3), pageOf([3, 4], 1, 3), pageOf([5], 2, 3)];
    const requested: number[] = [];

    const items = await firstValueFrom(
      fetchAllPages((page) => {
        requested.push(page);

        return of(pages[page]);
      }),
    );

    expect(requested).toEqual([0, 1, 2]);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('stops after the first page when there is only one or none', async () => {
    const requested: number[] = [];

    const items = await firstValueFrom(
      fetchAllPages((page) => {
        requested.push(page);

        return of(pageOf([], 0, 0));
      }),
    );

    expect(requested).toEqual([0]);
    expect(items).toEqual([]);
  });
});
