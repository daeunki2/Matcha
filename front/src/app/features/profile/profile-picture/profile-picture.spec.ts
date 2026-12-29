import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ProfilePhoto, ProfileService } from '../../../services/profile/profile.service';
import { NotificationService } from '../../../shared/services/notification.service';
import { ProfilePicture } from './profile-picture';

describe('ProfilePicture', () => {
  let fixture: ComponentFixture<ProfilePicture>;
  let photos: ProfilePhoto[];

  beforeEach(async () => {
    photos = [];

    await TestBed.configureTestingModule({
      imports: [ProfilePicture],
      providers: [
        { provide: ProfileService, useValue: { getPhotos: () => of(photos) } },
        { provide: NotificationService, useValue: { showError: vi.fn(), showSuccess: vi.fn() } },
      ],
    }).compileComponents();
  });

  function createComponent(): void {
    fixture = TestBed.createComponent(ProfilePicture);
    fixture.componentRef.setInput('initial', 'M');
    fixture.detectChanges();
  }

  it('shows the initial when no primary photo exists', () => {
    createComponent();

    expect(fixture.nativeElement.querySelector('.photo-initial').textContent.trim()).toBe('M');
  });

  it('shows the primary photo returned by the API', () => {
    photos = [{
      id: 4,
      isPrimary: true,
      createdAt: '2025-01-01T00:00:00',
      url: '/api/photos/4',
    }];
    createComponent();

    const image: HTMLImageElement = fixture.nativeElement.querySelector('.primary-photo img');
    expect(image.getAttribute('src')).toBe('/api/photos/4');
  });
});
