import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, pattern, required } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, AuthUser } from '../../../services/auth/auth.service';
import { AuthLayout } from '../auth-layout/auth-layout';

@Component({
  imports: [AuthLayout, FormField],
  selector: 'app-oauth-callback',
  templateUrl: './oauth-callback.html',
})
export class OAuthCallback {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly state = signal<'checking' | 'username-required' | 'error'>('checking');
  protected readonly errorMessage = signal('');
  protected readonly isSubmitting = signal(false);

  private readonly usernameModel = signal({ username: '' });
  protected readonly form = form(this.usernameModel, (schemaPath) => {
    required(schemaPath.username, { message: 'Username is required.' });
    pattern(schemaPath.username, /^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores.' });
  });

  protected readonly usernameErrors = computed(() =>
    this.form.username().touched() ? this.form.username().errors() : []
  );

  constructor() {
    const status = this.route.snapshot.queryParamMap.get('status');

    if (status === 'success') {
      this.authService.loadUser().subscribe({
        next: user => this.navigateAfterSignIn(user),
        error: () => this.fail('Unable to complete sign-in. Please try again.'),
      });
    } else if (status === 'username_required') {
      this.state.set('username-required');
    } else {
      this.fail('The sign-in response was not recognized. Please try again.');
    }
  }

  protected completeSignup(event: Event): void {
    event.preventDefault();
    if (this.form().invalid()) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    this.authService.completeOAuth(this.form.username().value()).subscribe({
      next: user => this.navigateAfterSignIn(user),
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.errorMessage.set('That username is already taken. Please choose another.');
        } else if (error instanceof HttpErrorResponse && error.status === 401) {
          this.errorMessage.set('Your signup session expired. Please start again.');
        } else {
          this.errorMessage.set('Unable to finish signup right now. Please try again.');
        }
      },
    });
  }

  private fail(message: string): void {
    this.errorMessage.set(message);
    this.state.set('error');
  }

  private navigateAfterSignIn(user: AuthUser): void {
    void this.router.navigate([user.profile_completed ? '/dashboard' : '/my_profile']);
  }
}
