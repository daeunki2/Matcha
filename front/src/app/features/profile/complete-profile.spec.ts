import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService, AuthUser } from '../../services/auth/auth.service';
import { ProfileService } from '../../services/profile/profile.service';
import { InterestsService } from '../../services/profile/interests.service';
import { LocationService } from '../../services/profile/location.service';
import { NotificationService } from '../../shared/services/notification.service';
import { CompleteProfile } from './complete-profile';

describe('CompleteProfile', () => {
  let fixture: ComponentFixture<CompleteProfile>;
  let updateProfile: ReturnType<typeof vi.fn>;
  let profile: {
    userId: number;
    gender: 'woman' | null;
    sexualPreference: 'bisexual' | null;
    bio: string | null;
  } | null;
  let showSuccess: ReturnType<typeof vi.fn>;
  let showError: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const user: AuthUser = {
      id: 1,
      username: 'matcha_user',
      email: 'user@example.com',
      firstName: 'Matcha',
      lastName: 'User',
      isVerified: true,
      profileCompleted: false,
    };
    profile = {
      userId: 1,
      gender: 'woman',
      sexualPreference: 'bisexual',
      bio: 'A short biography',
    };
    updateProfile = vi.fn(() => of(undefined));
    showSuccess = vi.fn();
    showError = vi.fn();

    await TestBed.configureTestingModule({
      imports: [CompleteProfile],
      providers: [
        { provide: AuthService, useValue: { user: () => user, loadUser: () => of(user) } },
        {
          provide: ProfileService,
          useValue: {
            profile: () => profile,
            profileStatus: () => 'resolved',
            getPhotos: () => of([]),
            updateProfile,
          },
        },
        { provide: InterestsService, useValue: { getAllInterests: () => of([]) } },
        { provide: LocationService, useValue: { searchLocations: () => of([]) } },
        { provide: NotificationService, useValue: { showSuccess, showError } },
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

  it('loads the profile fields and saves the account and profile details', () => {
    const element: HTMLElement = fixture.nativeElement;
    expect((element.querySelector('#gender') as HTMLSelectElement).value).toBe('woman');
    expect((element.querySelector('#interestedIn') as HTMLSelectElement).value).toBe('bisexual');
    expect((element.querySelector('#biography') as HTMLTextAreaElement).value).toBe('A short biography');

    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector('.profile-action');
    saveButton.click();

    expect(updateProfile).toHaveBeenCalledWith({
        email: 'user@example.com',
        firstName: 'Matcha',
        lastName: 'User',
        gender: 'woman',
        interestedIn: 'bisexual',
        biography: 'A short biography',
      },
      'user@example.com'
    );
    expect(showSuccess).toHaveBeenCalledWith('Profile saved successfully.');
    expect(showError).not.toHaveBeenCalled();
  });

  it('allows all editable profile fields to remain empty', () => {
    profile = null;
    fixture.destroy();
    fixture = TestBed.createComponent(CompleteProfile);
    fixture.detectChanges();

    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector('.profile-action');
    saveButton.click();

    expect(updateProfile).toHaveBeenCalledWith({
        email: 'user@example.com',
        firstName: 'Matcha',
        lastName: 'User',
        gender: '',
        interestedIn: '',
        biography: '',
      },
      'user@example.com'
    );
    expect(showSuccess).toHaveBeenCalledWith('Profile saved successfully.');
  });

  it('requires email before saving', () => {
    const element: HTMLElement = fixture.nativeElement;
    const email = element.querySelector('#email') as HTMLInputElement;
    email.value = '';
    email.dispatchEvent(new Event('input'));

    (element.querySelector('.profile-action') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(updateProfile).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Email is required.');
  });
});
