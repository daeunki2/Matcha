import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { OAuthCallback } from './oauth-callback';

describe('OAuthCallback', () => {
  let fixture: ComponentFixture<OAuthCallback>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [OAuthCallback],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ status: 'success' }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OAuthCallback);
    await fixture.whenStable();
  });
});
