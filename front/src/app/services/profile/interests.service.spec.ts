import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { InterestsService } from './interests.service';

describe('InterestsService', () => {
  let httpTestingController: HttpTestingController;
  let service: InterestsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        InterestsService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
    service = TestBed.inject(InterestsService);
  });

  afterEach(() => httpTestingController.verify());

  it('loads every catalog page', async () => {
    const result = firstValueFrom(service.getAllInterests());

    const firstPage = httpTestingController.expectOne(request =>
      request.url === '/api/interests'
      && request.params.get('limit') === '50'
      && request.params.get('offset') === '0'
    );
    firstPage.flush({
      interests: [{ id: 1, name: 'books' }],
      pagination: { has_more: true },
    });

    const secondPage = httpTestingController.expectOne(request =>
      request.url === '/api/interests'
      && request.params.get('offset') === '1'
    );
    secondPage.flush({
      interests: [{ id: 2, name: 'coffee' }],
      pagination: { has_more: false },
    });

    await expect(result).resolves.toEqual([
      { id: 1, name: 'books' },
      { id: 2, name: 'coffee' },
    ]);
  });
});
