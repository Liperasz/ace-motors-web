import { CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { ProductImage } from '../../catalog/catalog.models';
import { apiUrl } from '../../core/api/api-url';
import { ToastService } from '../../core/toast/toast.service';
import { GalleryManagerComponent } from './gallery-manager.component';

const images: ProductImage[] = [
  { id: 1, url: '/files/a.webp', altText: 'A', position: 1 },
  { id: 2, url: '/files/b.webp', altText: null, position: 2 },
  { id: 3, url: '/files/c.webp', altText: 'C', position: 3 },
];

@Component({
  imports: [GalleryManagerComponent],
  template: `<am-gallery-manager
    [productId]="7"
    [images]="images()"
    (changed)="images.set($event); emitted.push($event)"
  />`,
})
class HostComponent {
  readonly images = signal<ProductImage[]>(images);
  readonly emitted: ProductImage[][] = [];
}

function webp(name = 'a.webp', size = 100, type = 'image/webp') {
  const file = new File(['x'], name, { type });

  Object.defineProperty(file, 'size', { value: size });

  return file;
}

describe('GalleryManagerComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  async function setup() {
    const fixture = TestBed.createComponent(HostComponent);

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...element.querySelectorAll('[data-image]')].map((item) => item.getAttribute('data-image'));
    const select = async (...files: File[]) => {
      const input = element.querySelector<HTMLInputElement>('[data-file-input]')!;
      // o jsdom não tem DataTransfer, então a lista de arquivos é simulada
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };

    return { fixture, element, names, select };
  }

  it('shows the images by position with the first marked as cover', async () => {
    const { element, names } = await setup();

    expect(names()).toEqual(['1', '2', '3']);
    expect(element.querySelector('[data-image="1"]')!.textContent).toContain('Capa');
    expect(element.querySelector('[data-image="2"]')!.textContent).not.toContain('Capa');
  });

  it('refuses a png and a 6 MB webp without any request', async () => {
    const { element, select } = await setup();

    await select(webp('a.png', 100, 'image/png'), webp('big.webp', 6 * 1024 * 1024));

    httpMock.expectNone(() => true);
    expect(element.textContent).toContain('Envie a imagem em WebP.');
    expect(element.textContent).toContain('A imagem passa de 5 MB.');
    expect(element.querySelector('[data-pending]')).toBeNull();
  });

  it('uploads the pending files one at a time as multipart with file and altText', async () => {
    const { fixture, element, select } = await setup();
    const host = fixture.componentInstance;

    await select(webp('d.webp'), webp('e.webp'));

    const alt = element.querySelector<HTMLInputElement>('[data-pending] [data-alt]')!;

    alt.value = 'Frente';
    alt.dispatchEvent(new Event('input'));
    element.querySelector<HTMLButtonElement>('[data-upload]')!.click();
    await fixture.whenStable();

    const first = httpMock.expectOne(apiUrl('/products/7/images'));
    const body = first.request.body as FormData;

    expect((body.get('file') as File).name).toBe('d.webp');
    expect(body.get('altText')).toBe('Frente');
    expect(element.textContent).toContain('Enviando 1 de 2…');
    first.flush(
      { id: 4, url: '/files/d.webp', altText: 'Frente', position: 4 },
      { status: 201, statusText: 'Created' },
    );
    await fixture.whenStable();

    // o segundo só sai depois do primeiro
    await vi.waitFor(() => expect(element.textContent).toContain('Enviando 2 de 2…'));

    const second = httpMock.expectOne(apiUrl('/products/7/images'));

    expect((second.request.body as FormData).has('altText')).toBe(false);
    second.flush(
      { id: 5, url: '/files/e.webp', altText: null, position: 5 },
      { status: 201, statusText: 'Created' },
    );
    await fixture.whenStable();

    await vi.waitFor(() => expect(element.querySelector('[data-pending]')).toBeNull());

    expect(host.emitted.at(-1)!.map((image) => image.id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('shows the size message on a 413 and keeps the file pending', async () => {
    const { fixture, element, select } = await setup();
    const toast = TestBed.inject(ToastService);

    await select(webp('d.webp'));
    element.querySelector<HTMLButtonElement>('[data-upload]')!.click();
    await fixture.whenStable();

    httpMock
      .expectOne(apiUrl('/products/7/images'))
      .flush(null, { status: 413, statusText: 'Payload Too Large' });
    await fixture.whenStable();

    expect(toast.toasts().at(-1)?.message).toBe('A imagem passa de 5 MB.');
    expect(element.querySelector('[data-pending]')).not.toBeNull();
  });

  it('removes an image after confirming', async () => {
    const { fixture, element, names } = await setup();

    element.querySelector<HTMLButtonElement>('[data-image="2"] [data-remove]')!.click();
    await fixture.whenStable();
    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();
    await fixture.whenStable();

    httpMock
      .expectOne(apiUrl('/products/7/images/2'))
      .flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(names()).toEqual(['1', '3']);
    expect(fixture.componentInstance.emitted.at(-1)!.map((image) => image.id)).toEqual([1, 3]);
  });

  it('drags from index 2 to 0 and sends the whole id list', async () => {
    const { fixture, names } = await setup();
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);

    list.dropped.emit({ previousIndex: 2, currentIndex: 0 } as never);
    await fixture.whenStable();

    const request = httpMock.expectOne(apiUrl('/products/7/images/order'));

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ imageIds: [3, 1, 2] });
    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(names()).toEqual(['3', '1', '2']);
    expect(fixture.componentInstance.emitted.at(-1)!.map((image) => image.id)).toEqual([3, 1, 2]);
  });

  it('moves with the keyboard buttons', async () => {
    const { fixture, element } = await setup();

    element.querySelector<HTMLButtonElement>('[data-image="1"] [data-right]')!.click();
    await fixture.whenStable();

    expect(httpMock.expectOne(apiUrl('/products/7/images/order')).request.body).toEqual({
      imageIds: [2, 1, 3],
    });
  });

  it('restores the previous order and shows the error when the reorder fails', async () => {
    const { fixture, names } = await setup();
    const toast = TestBed.inject(ToastService);
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);

    list.dropped.emit({ previousIndex: 2, currentIndex: 0 } as never);
    await fixture.whenStable();

    expect(names()).toEqual(['3', '1', '2']);

    httpMock
      .expectOne(apiUrl('/products/7/images/order'))
      .flush([{ userMessage: 'Falhou.' }], { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(names()).toEqual(['1', '2', '3']);
    expect(toast.toasts().at(-1)?.message).toBe('Falhou.');
    expect(fixture.componentInstance.emitted.length).toBe(0);
  });
});
