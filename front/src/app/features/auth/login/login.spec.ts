import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Login } from './login';
import { AuthService, AuthUser } from '../../../services/auth/auth.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let loginMock: ReturnType<typeof vi.fn>;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    loginMock = vi.fn();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login: loginMock } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
    navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts provider login through top-level backend navigation links', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('a[href="/api/auth/google"]')).toBeTruthy();
    expect(element.querySelector('a[href="/api/auth/42"]')).toBeTruthy();
  });

  it('redirects users with an incomplete profile to my profile after login', async () => {
    submitLogin(fixture, loginMock, { profile_completed: false });

    expect(navigateSpy).toHaveBeenCalledWith(['/my_profile']);
  });

  it('redirects users with a completed profile to the dashboard after login', async () => {
    submitLogin(fixture, loginMock, { profile_completed: true });

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });
});

function submitLogin(
  fixture: ComponentFixture<Login>,
  loginMock: ReturnType<typeof vi.fn>,
  profile: Pick<AuthUser, 'profile_completed'>,
): void {
  loginMock.mockReturnValue(of({
    id: 1,
    username: 'matcha-user',
    email: 'user@example.com',
    first_name: 'Matcha',
    last_name: 'User',
    is_verified: true,
    ...profile,
  } satisfies AuthUser));

  fixture.componentInstance['loginModel'].set({
    username: 'matcha-user',
    password: 'Password123!',
  });
  fixture.componentInstance['onSubmit'](new Event('submit'));
}
