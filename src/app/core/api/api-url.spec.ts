import { environment } from '../../../environments/environment';
import { apiUrl, imageUrl } from './api-url';

describe('apiUrl', () => {
  it('prefixes the path with the configured API url', () => {
    expect(apiUrl('/api/products')).toBe(`${environment.apiUrl}/api/products`);
  });
});

describe('imageUrl', () => {
  it('returns null when there is no image path', () => {
    expect(imageUrl(null)).toBeNull();
  });

  it('builds an absolute url for an uploaded image', () => {
    expect(imageUrl('/uploads/products/x.webp')).toBe(
      `${environment.apiUrl}/uploads/products/x.webp`,
    );
  });
});
