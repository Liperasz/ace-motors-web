import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Profile } from '../core/auth/auth.models';
import { PasswordChangeRequest, ProfileUpdateRequest } from './account.models';

/** Dados da conta do cliente logado (`/me`). */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);

  update(body: ProfileUpdateRequest): Observable<Profile> {
    return this.http.put<Profile>(apiUrl('/me'), body);
  }

  changePassword(body: PasswordChangeRequest): Observable<void> {
    return this.http.put<void>(apiUrl('/me/password'), body);
  }

  deactivate(): Observable<void> {
    return this.http.delete<void>(apiUrl('/me'));
  }

  reactivate(): Observable<Profile> {
    return this.http.post<Profile>(apiUrl('/me/reactivate'), null);
  }
}
