import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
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
  let activatedRouteMock: { snapshot: { queryParamMap: ReturnType<typeof convertToParamMap> } };

  beforeEach(async () => {
    loginMock = vi.fn();
    activatedRouteMock = { snapshot: { queryParamMap: convertToParamMap({}) } };
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: activatedRouteMock },
        { provide: AuthService, useValue: { login: loginMock } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
    navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts provider login through top-level backend navigation links', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('a[href="/api/auth/google"]')).toBeTruthy();
    expect(element.querySelector('a[href="/api/auth/42"]')).toBeTruthy();
  });

  it('redirects users with an incomplete profile to the dashboard after login', async () => {
    submitLogin(fixture, loginMock, { profileCompleted: false });

    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects users with a completed profile to the dashboard after login', async () => {
    submitLogin(fixture, loginMock, { profileCompleted: true });

    expect(navigateSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('sends a newly verified email signup to my_profile after login', async () => {
    activatedRouteMock.snapshot.queryParamMap = convertToParamMap({ profileSetup: 'true' });
    submitLogin(fixture, loginMock, { profileCompleted: false });

    expect(navigateSpy).toHaveBeenCalledWith('/my_profile');
  });
});

function submitLogin(
  fixture: ComponentFixture<Login>,
  loginMock: ReturnType<typeof vi.fn>,
  profile: Pick<AuthUser, 'profileCompleted'>,
): void {
  loginMock.mockReturnValue(of({
    id: 1,
    username: 'matcha-user',
    email: 'user@example.com',
    firstName: 'Matcha',
    lastName: 'User',
    isVerified: true,
    ...profile,
  } satisfies AuthUser));

  fixture.componentInstance['loginModel'].set({
    username: 'matcha-user',
    password: 'Password123!',
  });
  fixture.componentInstance['onSubmit'](new Event('submit'));
}
