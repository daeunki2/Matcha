import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, computed, inject, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { InterestsService, Interest } from '../../../services/profile/interests.service';

const AUTOCOMPLETE_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

@Component({
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  selector: 'app-interests-autocomplete',
  styleUrl: './interests-autocomplete.scss',
  templateUrl: './interests-autocomplete.html',
})
export class InterestsAutocomplete {
  private readonly interestsService = inject(InterestsService);
  private readonly interestsResource = rxResource<Interest[], boolean>({
    params: () => true,
    stream: () => this.interestsService.getAllInterests(),
    defaultValue: [],
  });

  readonly selectedInterests = model<Interest[]>([]);
  protected readonly query = signal('');
  protected readonly isFocused = signal(false);
  protected readonly overlayPositions = AUTOCOMPLETE_POSITIONS;
  protected readonly interestsResourceStatus = this.interestsResource.status;

  protected readonly suggestions = computed(() => {
    const query = this.query().trim().toLowerCase();
    if (!query) {
      return [];
    }

    const selectedIds = new Set(this.selectedInterests().map(interest => interest.id));
    return this.interestsResource.value()
      .filter(interest =>
        !selectedIds.has(interest.id) && interest.name.toLowerCase().includes(query)
      )
      .slice(0, 10);
  });

  protected readonly isOpen = computed(() =>
    this.isFocused() && this.query().trim().length > 0 && this.suggestions().length > 0
  );

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected addInterest(interest: Interest): void {
    if (!this.selectedInterests().some(selected => selected.id === interest.id)) {
      this.selectedInterests.update(selected => [...selected, interest]);
    }
    this.query.set('');
  }

  protected removeInterest(interestId: number): void {
    this.selectedInterests.update(selected =>
      selected.filter(interest => interest.id !== interestId)
    );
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
      if (this.isOpen() && this.suggestions().length > 0) {
        this.addInterest(this.suggestions()[0]);
      }
    }
  }
}
