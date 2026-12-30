import { computed, Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, finalize, tap } from 'rxjs';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isVerified: boolean;
  profileCompleted: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private readonly API_URL = '/api/auth';

  private readonly userRequestId = signal<number | undefined>(undefined);
  private readonly userResource = rxResource<AuthUser | null, number | undefined>({
    params: () => this.userRequestId(),
    stream: () => this.http.get<AuthUser>(
        `${this.API_URL}/me`,
        { withCredentials: true }
      ),
    defaultValue: null,
  });

  public readonly user = computed(() =>
    this.userResource.hasValue() ? this.userResource.value() : null
  );
  public readonly isAuthenticated = computed(() => this.user() !== null);
  public readonly userStatus = this.userResource.status;
  public readonly userError = this.userResource.error;

  public userIsNotAuthenticated() {
    this.userRequestId.set(undefined);
    this.userResource.set(null);
  }

  public login(username: string, password: string): Observable<void> {
    return this.http.post<void>(
      `${this.API_URL}/login`,
      { username, password },
      { withCredentials: true }
    ).pipe(tap(() => this.loadUser()));
  }

  public completeOAuth(username: string): Observable<void> {
    return this.http.post<void>(
      `${this.API_URL}/oauth/complete`,
      { username },
      { withCredentials: true }
    );
  }

  public signup(firstname: string, lastname: string, username: string, email: string, password: string): Observable<HttpResponse<void>> {
    return this.http.post<void>(
        `${this.API_URL}/signup`,
        { first_name: firstname, last_name: lastname, username, email, password },
        { observe: 'response', withCredentials: true }
      );
  }

  public resendVerificationEmail(email: string): Observable<HttpResponse<void>> {
    return this.http.post<void>(
     `${this.API_URL}/resend-verification`,
     { email },
     { observe: 'response', withCredentials: true }
    )
  }

  public verifyEmail(token: string): Observable<HttpResponse<void>> {
    return this.http.post<void>(
     `${this.API_URL}/verify-email`,
     { token },
     { observe: 'response', withCredentials: true }
    )
  }

  public forgotPassword(email: string): Observable<HttpResponse<void>> {
    return this.http.post<void>(
      `${this.API_URL}/forgot-password`,
      { email },
      { observe: 'response', withCredentials: true }
    );
  }

  public resetPassword(token: string, password: string): Observable<HttpResponse<void>> {
    return this.http.post<void>(
      `${this.API_URL}/reset-password`,
      { token, password },
      { observe: 'response', withCredentials: true }
    );
  }

  public refreshSession(): Observable<void> {
    return this.http.post<void>(
      `${this.API_URL}/refresh`,
      {},
      { withCredentials: true }
    );
  }

  public logout(): Observable<void> {
    return this.http.post<void>(
      `${this.API_URL}/logout`,
      {},
      { withCredentials: true }
    ).pipe(
      finalize(() => this.clearSession())
    );
  }

  public loadUser(): void {
    this.userRequestId.update(requestId => (requestId ?? 0) + 1);
  }

  private clearSession(): void {
    this.userIsNotAuthenticated();
  }
}