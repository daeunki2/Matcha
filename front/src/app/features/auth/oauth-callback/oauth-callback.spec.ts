import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService, AuthUser } from '../../../services/auth/auth.service';
import { OAuthCallback } from './oauth-callback';

describe('OAuthCallback', () => {
  let fixture: ComponentFixture<OAuthCallback>;
  let navigateSpy: ReturnType<typeof vi.spyOn>;
  let loadUserMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    loadUserMock = vi.fn().mockReturnValue(of({
      id: 1,
      username: 'matcha-user',
      email: 'user@example.com',
      first_name: 'Matcha',
      last_name: 'User',
      is_verified: true,
      profile_completed: false,
    } satisfies AuthUser));

    await TestBed.configureTestingModule({
      imports: [OAuthCallback],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ status: 'success' }) } },
        },
        { provide: AuthService, useValue: { loadUser: loadUserMock } },
      ],
    }).compileComponents();

    navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(OAuthCallback);
    await fixture.whenStable();
  });

  it('redirects OAuth users with an incomplete profile to my profile', () => {
    expect(loadUserMock).toHaveBeenCalledOnce();
    expect(navigateSpy).toHaveBeenCalledWith(['/my_profile']);
  });
});
