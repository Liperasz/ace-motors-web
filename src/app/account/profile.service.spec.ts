import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Profile } from '../core/auth/auth.models';
import { apiUrl } from '../core/api/api-url';
import { ProfileService } from './profile.service';

const profile: Profile = {
  id: 1,
  name: 'Ana',
  email: 'ana@example.com',
  userType: 'CLIENT',
  status: 'ACTIVE',
  deactivatedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ProfileService', () => {
  let service: ProfileService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProfileService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('updates the profile with PUT /me', async () => {
    const body = { name: 'Ana', email: 'nova@example.com', currentPassword: 'senha12345' };
    const result = firstValueFrom(service.update(body));

    const request = httpMock.expectOne(apiUrl('/me'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(profile);

    expect((await result).id).toBe(1);
  });

  it('changes the password with PUT /me/password', async () => {
    const body = { currentPassword: 'senha12345', newPassword: 'outra123456' };
    const result = firstValueFrom(service.changePassword(body));

    const request = httpMock.expectOne(apiUrl('/me/password'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(null);

    await result;
  });

  it('deactivates the account with DELETE /me', async () => {
    const result = firstValueFrom(service.deactivate());

    const request = httpMock.expectOne(apiUrl('/me'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('reactivates the account with POST /me/reactivate', async () => {
    const result = firstValueFrom(service.reactivate());

    const request = httpMock.expectOne(apiUrl('/me/reactivate'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush({ ...profile, status: 'ACTIVE', deactivatedAt: null });

    expect((await result).status).toBe('ACTIVE');
  });
});
