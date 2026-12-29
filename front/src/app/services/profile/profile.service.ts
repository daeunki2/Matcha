import { HttpClient } from '@angular/common/http';
import { computed, Injectable, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, forkJoin, map, of, switchMap, tap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { LocationCandidate, LocationService } from './location.service';

export type ProfileGender = 'man' | 'woman' | 'other';
export type SexualPreference = 'heterosexual' | 'homosexual' | 'bisexual';

export interface UserProfile {
  userId: number;
  gender: ProfileGender | null;
  sexualPreference: SexualPreference | null;
  bio: string | null;
  location: {
    label: string;
    latitude: number;
    longitude: number;
    source: 'gps' | 'manual';
  } | null;
}

interface UserProfileResponse {
  profile: UserProfile | null;
}

export interface ProfilePhoto {
  id: number;
  isPrimary: boolean;
  createdAt: string;
  url: string;
}

export interface ProfileUpdate {
  email: string;
  firstName: string;
  lastName: string;
  gender: ProfileGender | '';
  interestedIn: SexualPreference | '';
  biography: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly locationService = inject(LocationService);
  private readonly usersUrl = '/api/users/me';
  private readonly photosUrl = `${this.usersUrl}/photos`;
  private readonly profileResource = rxResource<UserProfile | null, number | undefined>({
    params: () => this.authService.user()?.id,
    stream: () => this.http
      .get<UserProfileResponse>(`${this.usersUrl}/profile`, { withCredentials: true })
      .pipe(map(response => response.profile)),
    defaultValue: null,
  });
  readonly profile = computed(() =>
    this.profileResource.hasValue() ? this.profileResource.value() : null
  );
  readonly profileStatus = this.profileResource.status;

  updateProfile(
    update: ProfileUpdate,
    currentEmail: string,
    location?: LocationCandidate
  ): Observable<void> {
    // TODO: Email changes require the separate password-and-verification flow.
    if (update.email !== currentEmail) {
      return throwError(() => new Error('Email changes require the email verification flow.'));
    }

    const accountUpdate: { firstName?: string; lastName?: string } = {};
    if (update.firstName.trim()) {
      accountUpdate.firstName = update.firstName.trim();
    }
    if (update.lastName.trim()) {
      accountUpdate.lastName = update.lastName.trim();
    }

    const accountRequest = Object.keys(accountUpdate).length
      ? this.http.patch<void>(this.usersUrl, accountUpdate, { withCredentials: true })
      : of(undefined);
    const profileRequest = this.http.patch<UserProfileResponse>(
      `${this.usersUrl}/profile`,
      {
        gender: update.gender || null,
        sexualPreference: update.interestedIn || null,
        bio: update.biography,
      },
      { withCredentials: true }
    );

    return forkJoin({ account: accountRequest, profile: profileRequest }).pipe(
      switchMap(result => {
        if (!location) {
          this.profileResource.set(result.profile.profile);
          return of(undefined);
        }

        return this.locationService.saveLocation(location).pipe(
          tap(savedLocation => {
            const profile = result.profile.profile;
            this.profileResource.set(profile ? { ...profile, location: savedLocation } : null);
          }),
          map(() => undefined)
        );
      })
    );
  }

  getPhotos(): Observable<ProfilePhoto[]> {
    return this.http.get<ProfilePhoto[]>(this.photosUrl, { withCredentials: true });
  }

  uploadPhoto(file: File): Observable<ProfilePhoto> {
    const formData = new FormData();
    formData.append('photo', file);

    return this.http.post<ProfilePhoto>(this.photosUrl, formData, { withCredentials: true });
  }

  setPrimaryPhoto(photoId: number): Observable<ProfilePhoto> {
    return this.http.request<ProfilePhoto>(
      'PATCH',
      `${this.photosUrl}/${photoId}/primary`,
      { withCredentials: true }
    );
  }
}
