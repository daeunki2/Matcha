import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LocationCandidate, LocationService } from '../../../services/profile/location.service';
import { LocationAutocomplete } from './location-autocomplete';

describe('LocationAutocomplete', () => {
  let fixture: ComponentFixture<LocationAutocomplete>;
  let searchLocations: ReturnType<typeof vi.fn>;
  const brooklyn: LocationCandidate = {
    label: 'Brooklyn, New York, United States',
    latitude: 40.6782,
    longitude: -73.9442,
  };

  beforeEach(async () => {
    searchLocations = vi.fn(() => of([brooklyn]));
    await TestBed.configureTestingModule({
      imports: [LocationAutocomplete],
      providers: [
        { provide: LocationService, useValue: { searchLocations } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LocationAutocomplete);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    document.body.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('debounces location searches, shows results, and selects a location', async () => {
    const input = fixture.nativeElement.querySelector('#location-search') as HTMLInputElement;
    input.dispatchEvent(new Event('focus'));
    input.value = 'Brooklyn';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    await new Promise(resolve => setTimeout(resolve, 200));
    expect(searchLocations).not.toHaveBeenCalled();

    await new Promise(resolve => setTimeout(resolve, 150));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(searchLocations).toHaveBeenCalledWith('Brooklyn');

    const option = document.body.querySelector('.location-option') as HTMLButtonElement;
    expect(option.textContent).toContain(brooklyn.label);
    option.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedLocation()).toEqual(brooklyn);
    expect(fixture.nativeElement.textContent).toContain(brooklyn.label);
  });
});
