import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { email, form, FormField, maxLength, required } from '@angular/forms/signals';
import { AuthService } from '../../services/auth/auth.service';
import { LocationCandidate } from '../../services/profile/location.service';
import { ProfileGender, ProfileService, SexualPreference } from '../../services/profile/profile.service';
import { NotificationService } from '../../shared/services/notification.service';
import { Interest } from '../../services/profile/interests.service';
import { InterestsAutocomplete } from './interests-autocomplete/interests-autocomplete';
import { LocationAutocomplete } from './location-autocomplete/location-autocomplete';
import { ProfilePicture } from './profile-picture/profile-picture';

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  gender: ProfileGender | '';
  interestedIn: SexualPreference | '';
  biography: string;
}

@Component({
  imports: [FormField, InterestsAutocomplete, LocationAutocomplete, ProfilePicture],
  selector: 'app-complete-profile',
  styleUrl: './complete-profile.scss',
  templateUrl: './complete-profile.html',
})
export class CompleteProfile {
  protected readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly notificationService = inject(NotificationService);

  protected readonly submitAttempted = signal(false);
  protected readonly isSaving = signal(false);
  // TODO: Load the user's saved interests; profile reads currently omit the selection.
  protected readonly selectedInterests = signal<Interest[]>([]);
  protected readonly selectedLocation = signal<LocationCandidate | null>(null);
  private readonly savedLocation = signal<LocationCandidate | null>(null);

  private readonly profileModel = signal<ProfileForm>({
    firstName: this.authService.user()?.firstName ?? '',
    lastName: this.authService.user()?.lastName ?? '',
    email: this.authService.user()?.email ?? '',
    gender: this.profileService.profile()?.gender ?? '',
    interestedIn: this.profileService.profile()?.sexualPreference ?? '',
    biography: this.profileService.profile()?.bio ?? '',
  });

  constructor() {
    effect(() => {
      const status = this.profileService.profileStatus();
      if (status === 'error') {
        this.notificationService.showError('Unable to load your profile details.');
        return;
      }
      if (status !== 'resolved' && status !== 'local') {
        return;
      }

      const profile = this.profileService.profile();
      const location = profile?.location
        ? {
          label: profile.location.label,
          latitude: profile.location.latitude,
          longitude: profile.location.longitude,
        }
        : null;
      untracked(() => this.profileModel.update(model => ({
        ...model,
        gender: profile?.gender ?? '',
        interestedIn: profile?.sexualPreference ?? '',
        biography: profile?.bio ?? '',
      })));
      untracked(() => {
        this.selectedLocation.set(location);
        this.savedLocation.set(location);
      });
    });
  }

  protected readonly form = form(this.profileModel, (schemaPath) => {
    required(schemaPath.email, { message: 'Email is required.' });
    email(schemaPath.email, { message: 'Email format is invalid.' });
    maxLength(schemaPath.biography, 250, { message: 'Biography can be at most 250 characters.' });
  });

  protected readonly emailErrors = computed(() =>
    this.submitAttempted() || this.form.email().touched() ? this.form.email().errors() : []
  );

  protected get photoInitial(): string {
    return this.profileModel().firstName.trim().charAt(0).toUpperCase()
      || this.authService.user()?.email?.charAt(0).toUpperCase()
      || '?';
  }

  protected saveProfile(): void {
    if (this.isSaving()) {
      return;
    }

    if (this.form().invalid()) {
      this.submitAttempted.set(true);
      return;
    }

    this.isSaving.set(true);
    const location = this.selectedLocation();
    const savedLocation = this.savedLocation();
    const locationChanged = location !== null && (
      savedLocation === null
      || location.label !== savedLocation.label
      || location.latitude !== savedLocation.latitude
      || location.longitude !== savedLocation.longitude
    );
    const update = locationChanged
      ? this.profileService.updateProfile(
        this.profileModel(),
        this.authService.user()?.email ?? '',
        location
      )
      : this.profileService.updateProfile(
        this.profileModel(),
        this.authService.user()?.email ?? ''
      );

    update.subscribe({
      next: () => {
        this.authService.loadUser();
        this.isSaving.set(false);
        this.notificationService.showSuccess('Profile saved successfully.');
      },
      error: () => {
        this.isSaving.set(false);
        this.notificationService.showError('Unable to save your profile. Please try again.');
      },
    });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.saveProfile();
  }
}
