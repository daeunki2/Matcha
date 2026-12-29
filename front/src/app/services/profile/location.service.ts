import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface LocationCandidate {
  label: string;
  latitude: number;
  longitude: number;
}

export interface SavedLocation extends LocationCandidate {
  source: 'gps' | 'manual';
}

interface LocationSearchResponse {
  items: LocationCandidate[];
}

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  private readonly http = inject(HttpClient);

  searchLocations(query: string): Observable<LocationCandidate[]> {
    return this.http.get<LocationSearchResponse>('/api/locations/search', {
      params: { q: query },
      withCredentials: true,
    }).pipe(map(response => response.items));
  }

  saveLocation(location: LocationCandidate): Observable<SavedLocation> {
    return this.http.put<SavedLocation>(
      '/api/users/me/location',
      { ...location, source: 'manual' },
      { withCredentials: true }
    );
  }
}
