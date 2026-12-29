import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, computed, inject, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { switchMap, timer } from 'rxjs';
import { LocationCandidate, LocationService } from '../../../services/profile/location.service';

const AUTOCOMPLETE_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

@Component({
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  selector: 'app-location-autocomplete',
  styleUrl: './location-autocomplete.scss',
  templateUrl: './location-autocomplete.html',
})
export class LocationAutocomplete {
  private readonly locationService = inject(LocationService);
  private readonly query = signal('');
  private readonly locationResource = rxResource<LocationCandidate[], string | undefined>({
    params: () => {
      const query = this.query().trim();
      return query.length >= 2 ? query : undefined;
    },
    stream: ({ params }) => timer(300).pipe(
      switchMap(() => this.locationService.searchLocations(params))
    ),
    defaultValue: [],
  });

  readonly selectedLocation = model<LocationCandidate | null>(null);
  protected readonly isFocused = signal(false);
  protected readonly overlayPositions = AUTOCOMPLETE_POSITIONS;
  protected readonly resourceStatus = this.locationResource.status;
  protected readonly queryLength = computed(() => this.query().trim().length);
  protected readonly suggestions = computed(() => this.locationResource.value());
  protected readonly isOpen = computed(() =>
    this.isFocused()
    && this.queryLength() >= 2
    && this.resourceStatus() === 'resolved'
    && this.suggestions().length > 0
  );

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected selectLocation(location: LocationCandidate): void {
    this.selectedLocation.set(location);
    this.query.set('');
  }

  protected closeSuggestions(): void {
    this.isFocused.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeSuggestions();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (this.isOpen()) {
        this.selectLocation(this.suggestions()[0]);
      }
    }
  }
}
