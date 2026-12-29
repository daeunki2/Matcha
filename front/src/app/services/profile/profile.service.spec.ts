import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  let service: ProfileService;
  let httpTestingController: HttpTestingController;
  let currentUser: WritableSignal<{ id: number; email: string } | null>;

  beforeEach(() => {
    currentUser = signal<{ id: number; email: string } | null>(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: currentUser } },
      ],
    });

    service = TestBed.inject(ProfileService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('loads profile data automatically when a user becomes available', async () => {
    currentUser.set({ id: 7, email: 'ada@example.com' });
    TestBed.tick();

    const request = httpTestingController.expectOne('/api/users/me/profile');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      profile: {
        userId: 7,
        gender: 'woman',
        sexualPreference: 'bisexual',
        bio: 'Hello',
        location: null,
      },
    });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(service.profile()).toEqual({
      userId: 7,
      gender: 'woman',
      sexualPreference: 'bisexual',
      bio: 'Hello',
      location: null,
    });
  });

  it('updates account and profile fields through one service method', () => {
    service.updateProfile({
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      gender: 'woman',
      interestedIn: 'bisexual',
      biography: 'Hello',
    }, 'ada@example.com').subscribe();

    const accountRequest = httpTestingController.expectOne('/api/users/me');
    expect(accountRequest.request.method).toBe('PATCH');
    expect(accountRequest.request.body).toEqual({ firstName: 'Ada', lastName: 'Lovelace' });
    accountRequest.flush({});

    const profileRequest = httpTestingController.expectOne('/api/users/me/profile');
    expect(profileRequest.request.method).toBe('PATCH');
    expect(profileRequest.request.body).toEqual({
      gender: 'woman',
      sexualPreference: 'bisexual',
      bio: 'Hello',
    });
    profileRequest.flush({
      profile: {
        userId: 4,
        gender: 'woman',
        sexualPreference: 'bisexual',
        bio: 'Hello',
        location: null,
      },
    });
    expect(service.profile()).toEqual({
      userId: 4,
      gender: 'woman',
      sexualPreference: 'bisexual',
      bio: 'Hello',
      location: null,
    });
  });

  it('allows optional fields to stay empty and omits blank names from the account request', () => {
    service.updateProfile({
      email: 'ada@example.com',
      firstName: '',
      lastName: '',
      gender: '',
      interestedIn: '',
      biography: '',
    }, 'ada@example.com').subscribe();

    httpTestingController.expectNone('/api/users/me');
    const profileRequest = httpTestingController.expectOne('/api/users/me/profile');
    expect(profileRequest.request.body).toEqual({
      gender: null,
      sexualPreference: null,
      bio: '',
    });
    profileRequest.flush({ profile: null });
  });

  it('saves a selected location through the same profile update operation', () => {
    service.updateProfile({
      email: 'ada@example.com',
      firstName: '',
      lastName: '',
      gender: '',
      interestedIn: '',
      biography: '',
    }, 'ada@example.com', {
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
    }).subscribe();

    const profileRequest = httpTestingController.expectOne('/api/users/me/profile');
    profileRequest.flush({
      profile: {
        userId: 7,
        gender: null,
        sexualPreference: null,
        bio: null,
        location: null,
      },
    });

    const locationRequest = httpTestingController.expectOne('/api/users/me/location');
    expect(locationRequest.request.method).toBe('PUT');
    expect(locationRequest.request.body).toEqual({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
      source: 'manual',
    });
    locationRequest.flush({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
      source: 'manual',
    });

    expect(service.profile()?.location).toEqual({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
      source: 'manual',
    });
  });

  it('rejects email changes because they require verification and the current password', () => {
    let receivedError: unknown;

    service.updateProfile({
      email: 'new@example.com',
      firstName: '',
      lastName: '',
      gender: '',
      interestedIn: '',
      biography: '',
    }, 'ada@example.com').subscribe({ error: error => receivedError = error });

    expect(receivedError).toEqual(new Error('Email changes require the email verification flow.'));
    httpTestingController.expectNone('/api/users/me');
    httpTestingController.expectNone('/api/users/me/profile');
  });

  it('uses the profile photo endpoints and multipart field name', () => {
    service.getPhotos().subscribe();
    const listRequest = httpTestingController.expectOne('/api/users/me/photos');
    expect(listRequest.request.method).toBe('GET');
    listRequest.flush([]);

    const file = new File(['image'], 'profile.jpg', { type: 'image/jpeg' });
    service.uploadPhoto(file).subscribe();
    const uploadRequest = httpTestingController.expectOne('/api/users/me/photos');
    expect(uploadRequest.request.method).toBe('POST');
    expect(uploadRequest.request.body.get('photo')).toBe(file);
    uploadRequest.flush({ id: 8, isPrimary: true, createdAt: '2025-01-01', url: '/api/photos/8' });

    service.setPrimaryPhoto(8).subscribe();
    const primaryRequest = httpTestingController.expectOne('/api/users/me/photos/8/primary');
    expect(primaryRequest.request.method).toBe('PATCH');
    expect(primaryRequest.request.body).toBeNull();
    primaryRequest.flush({ id: 8, isPrimary: true, createdAt: '2025-01-01', url: '/api/photos/8' });
  });
});
