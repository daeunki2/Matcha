import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Interest, InterestsService } from '../../../services/profile/interests.service';
import { InterestsAutocomplete } from './interests-autocomplete';

describe('InterestsAutocomplete', () => {
  let fixture: ComponentFixture<InterestsAutocomplete>;
  const interests: Interest[] = [
    { id: 1, name: 'books' },
    { id: 2, name: 'coffee' },
    { id: 3, name: 'cooking' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InterestsAutocomplete],
      providers: [
        { provide: InterestsService, useValue: { getAllInterests: () => of(interests) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InterestsAutocomplete);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    document.body.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('filters the loaded catalog and adds/removes an interest tag', () => {
    const input = fixture.nativeElement.querySelector('#interest-search') as HTMLInputElement;
    input.value = 'COF';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    const option = document.body.querySelector('.interest-option') as HTMLButtonElement;
    expect(option.textContent).toContain('#coffee');
    expect(document.body.querySelectorAll('.interest-option')).toHaveLength(1);

    option.click();
    fixture.detectChanges();

    const tag = fixture.nativeElement.querySelector('.interest-tag') as HTMLSpanElement;
    expect(tag.tagName).toBe('SPAN');
    expect(tag.textContent).toContain('#coffee');

    (tag.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.interest-tag')).toBeNull();
  });
});
