import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, maxLength, required } from '@angular/forms/signals';
import { AuthService } from '../../services/auth/auth.service';
import { NotificationService } from '../../shared/services/notification.service';

interface ProfileFormModel {
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  interestedIn: string;
  biography: string;
}

@Component({
  imports: [FormField],
  selector: 'app-complete-profile',
  styleUrl: './complete-profile.scss',
  templateUrl: './complete-profile.html',
})
export class CompleteProfile {
  protected readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  protected readonly submitAttempted = signal(false);

  private readonly profileModel = signal<ProfileFormModel>({
    firstName: this.authService.user()?.firstName ?? '',
    lastName: this.authService.user()?.lastName ?? '',
    email: this.authService.user()?.email ?? '',
    gender: 'Non-binary',
    interestedIn: 'All genders',
    biography: '',
  });

  protected readonly form = form(this.profileModel, (schemaPath) => {
    required(schemaPath.firstName, { message: 'First name is required.' });
    required(schemaPath.lastName, { message: 'Last name is required.' });
    required(schemaPath.email, { message: 'Email is required.' });
    email(schemaPath.email, { message: 'Email format is invalid.' });
    maxLength(schemaPath.biography, 500, { message: 'Biography can be at most 500 characters.' });
  });

  protected readonly firstNameErrors = computed(() =>
    this.submitAttempted() || this.form.firstName().touched() ? this.form.firstName().errors() : []
  );
  protected readonly lastNameErrors = computed(() =>
    this.submitAttempted() || this.form.lastName().touched() ? this.form.lastName().errors() : []
  );
  protected readonly emailErrors = computed(() =>
    this.submitAttempted() || this.form.email().touched() ? this.form.email().errors() : []
  );

  protected get photoInitial(): string {
    return this.profileModel().firstName.trim().charAt(0).toUpperCase()
      || this.authService.user()?.username?.charAt(0).toUpperCase()
      || '?';
  }

  protected saveProfile(): void {
    if (this.form().invalid()) {
      this.submitAttempted.set(true);
      return;
    }

    this.notificationService.showInfo('SOON: Profile saved successfully');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.saveProfile();
  }
}
