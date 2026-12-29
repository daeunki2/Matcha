import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../services/auth/auth.service';
import { OAuthCallback } from './oauth-callback';

describe('OAuthCallback', () => {
  let fixture: ComponentFixture<OAuthCallback>;
  let completeOAuth: ReturnType<typeof vi.fn>;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  async function createComponent(status: string): Promise<void> {
    completeOAuth = vi.fn(() => of(undefined));
    await TestBed.configureTestingModule({
      imports: [OAuthCallback],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ status }) } },
        },
        { provide: AuthService, useValue: { completeOAuth } },
      ],
    }).compileComponents();

    navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(OAuthCallback);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('sends an existing OAuth login to the dashboard', async () => {
    await createComponent('success');

    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('sends an OAuth signup to my_profile after username completion', async () => {
    await createComponent('username_required');

    fixture.componentInstance['usernameModel'].set({ username: 'new_user' });
    fixture.componentInstance['completeSignup'](new Event('submit'));

    expect(completeOAuth).toHaveBeenCalledWith('new_user');
    expect(navigateSpy).toHaveBeenCalledWith('/my_profile');
  });
});
