import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService, AuthUser } from './auth.service';
import { profileCompletionGuard } from './profile-completion.guard';

@Component({ standalone: true, template: '' })
class TestPage {}

describe('profileCompletionGuard', () => {
  const incompleteUser: AuthUser = {
    id: 1,
    username: 'matcha-user',
    email: 'user@example.com',
    firstName: 'Matcha',
    lastName: 'User',
    isVerified: true,
    profileCompleted: false,
  };
  const completeUser: AuthUser = {
    ...incompleteUser,
    profileCompleted: true,
  };
  let userMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    userMock = vi.fn().mockReturnValue(incompleteUser);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{
          path: '',
          canActivateChild: [profileCompletionGuard],
          children: [
            { path: 'dashboard', component: TestPage },
            { path: 'my_profile', component: TestPage },
          ],
        }]),
        { provide: AuthService, useValue: { user: userMock } },
      ],
    });
  });

  it('redirects an incomplete user to my_profile', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/dashboard');

    expect(router.url).toBe('/my_profile');
  });

  it('allows an incomplete user to open my_profile', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/my_profile');

    expect(router.url).toBe('/my_profile');
  });

  it('allows a complete user to open dashboard', async () => {
    userMock.mockReturnValue(completeUser);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/dashboard');

    expect(router.url).toBe('/dashboard');
  });
});
