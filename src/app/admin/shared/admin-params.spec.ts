import { adminParams } from './admin-params';

describe('adminParams', () => {
  it('drops undefined, null and empty values', () => {
    const params = adminParams({ name: '', status: undefined, categoryId: null, page: 0 });

    expect(params.toString()).toBe('page=0');
  });

  it('keeps false and zero because they are real filter values', () => {
    const params = adminParams({ active: false, page: 0, size: 20 });

    expect(params.toString()).toBe('active=false&page=0&size=20');
  });

  it('keeps the insertion order of the keys', () => {
    const params = adminParams({ sort: 'name', page: 2 });

    expect(params.toString()).toBe('sort=name&page=2');
  });
});
