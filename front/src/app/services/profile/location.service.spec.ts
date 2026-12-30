import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LocationService } from './location.service';

describe('LocationService', () => {
  let httpTestingController: HttpTestingController;
  let service: LocationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        LocationService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
    service = TestBed.inject(LocationService);
  });

  afterEach(() => httpTestingController.verify());

  it('searches the backend for locations', () => {
    let result: unknown;
    service.searchLocations('Brooklyn').subscribe(value => result = value);

    const request = httpTestingController.expectOne('/api/locations/search?q=Brooklyn');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      items: [{ label: 'Brooklyn, New York, United States', latitude: 40.6782, longitude: -73.9442 }],
    });

    expect(result).toEqual([
      { label: 'Brooklyn, New York, United States', latitude: 40.6782, longitude: -73.9442 },
    ]);
  });

  it('saves a selected location as a manual location', () => {
    service.saveLocation({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
    }).subscribe();

    const request = httpTestingController.expectOne('/api/users/me/location');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
      source: 'manual',
    });
    request.flush({
      label: 'Brooklyn, New York, United States',
      latitude: 40.6782,
      longitude: -73.9442,
      source: 'manual',
    });
  });
});
