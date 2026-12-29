import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { ProfileService } from '../profile/profile.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthService);
    TestBed.inject(ProfileService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('logs in with a username and loads the current user', async () => {
    let loginCompleted = false;

    service.login('matcha-user', 'Password123!').subscribe(() => {
      loginCompleted = true;
    });

    const loginRequest = httpTestingController.expectOne('/api/auth/login');
    expect(loginRequest.request.method).toBe('POST');
    expect(loginRequest.request.body).toEqual({
      username: 'matcha-user',
      password: 'Password123!',
    });
    expect(loginRequest.request.withCredentials).toBe(true);
    loginRequest.flush({ message: 'Login successful.' });

    TestBed.tick();
    const currentUserRequest = httpTestingController.expectOne('/api/auth/me');
    currentUserRequest.flush({
      id: 1,
      username: 'matcha-user',
      email: 'user@example.com',
      firstName: 'Matcha',
      lastName: 'User',
      isVerified: true,
      profileCompleted: false,
    });

    await Promise.resolve();
    TestBed.tick();
    const profileRequest = httpTestingController.expectOne('/api/users/me/profile');
    profileRequest.flush({
      profile: {
        userId: 1,
        gender: null,
        sexualPreference: null,
        bio: null,
      },
    });
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(loginCompleted).toBe(true);
    expect(service.user()?.firstName).toBe('Matcha');
    expect(service.user()?.lastName).toBe('User');
    expect(service.user()?.isVerified).toBe(true);
    expect(service.user()?.profileCompleted).toBe(false);
    expect(service.isAuthenticated()).toBe(true);
    expect(TestBed.inject(ProfileService).profile()).toEqual({
      userId: 1,
      gender: null,
      sexualPreference: null,
      bio: null,
    });
  });

  it('sends the backend reset-password field name', () => {
    service.resetPassword('reset-token', 'NewPassword123!').subscribe();

    const request = httpTestingController.expectOne('/api/auth/reset-password');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      token: 'reset-token',
      password: 'NewPassword123!',
    });
    request.flush({ message: 'Password reset successfully.' });
  });
});
