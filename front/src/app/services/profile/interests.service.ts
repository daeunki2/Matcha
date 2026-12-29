import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, switchMap, throwError } from 'rxjs';

export interface Interest {
  id: number;
  name: string;
}

interface InterestPage {
  interests: Interest[];
  pagination: {
    has_more: boolean;
  };
}

@Injectable({
  providedIn: 'root',
})
export class InterestsService {
  private readonly http = inject(HttpClient);
  private readonly interestsUrl = '/api/interests';
  private readonly pageSize = 50;

  getAllInterests(): Observable<Interest[]> {
    return this.loadPage(0, []);
  }

  private loadPage(offset: number, loaded: Interest[]): Observable<Interest[]> {
    return this.http.get<InterestPage>(this.interestsUrl, {
      params: { limit: this.pageSize, offset },
      withCredentials: true,
    }).pipe(
      switchMap(page => {
        const interests = [...loaded, ...page.interests];
        if (!page.pagination.has_more) {
          return of(interests);
        }
        if (page.interests.length === 0) {
          return throwError(() => new Error('Interest catalog pagination did not advance.'));
        }
        return this.loadPage(offset + page.interests.length, interests);
      })
    );
  }
}
