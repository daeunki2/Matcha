import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService, AuthUser } from '../../services/auth/auth.service';
import { NotificationService } from '../../shared/services/notification.service';
import { CompleteProfile } from './complete-profile';

describe('CompleteProfile', () => {
  let fixture: ComponentFixture<CompleteProfile>;
  let showInfo: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const user: AuthUser = {
      id: 1,
      username: 'matcha-user',
      email: 'user@example.com',
      firstName: 'Matcha',
      lastName: 'User',
      isVerified: true,
      profileCompleted: false,
    };
    showInfo = vi.fn();

    await TestBed.configureTestingModule({
      imports: [CompleteProfile],
      providers: [
        { provide: AuthService, useValue: { user: () => user } },
        { provide: NotificationService, useValue: { showInfo } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CompleteProfile);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('initializes signal form fields from the authenticated user', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect((element.querySelector('[autocomplete="given-name"]') as HTMLInputElement).value).toBe('Matcha');
    expect((element.querySelector('[autocomplete="family-name"]') as HTMLInputElement).value).toBe('User');
    expect((element.querySelector('[autocomplete="email"]') as HTMLInputElement).value).toBe('user@example.com');
  });

  it('shows the placeholder save notification when the signal form is valid', () => {
    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector('.profile-action');

    saveButton.click();

    expect(showInfo).toHaveBeenCalledWith('SOON: Profile saved successfully');
  });
});
