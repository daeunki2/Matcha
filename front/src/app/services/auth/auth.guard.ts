import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, CanActivateFn } from '@angular/router';
import { catchError, filter, map, of, switchMap, take, tap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const injector = inject(Injector);
  const loginUrl = router.createUrlTree(['/login']);

  const waitForUser = () => {
    let loadingStarted = false;
    return toObservable(authService.userStatus, { injector }).pipe(
      tap(status => {
        if (status === 'loading' || status === 'reloading') {
          loadingStarted = true;
        }
      }),
      filter(status => loadingStarted && (status === 'resolved' || status === 'error')),
      take(1),
      switchMap(status => {
        if (status === 'error') {
          return throwError(() => authService.userError() ?? new Error('Unable to load the current user.'));
        }
        return of(authService.user() !== null);
      })
    );
  };

  const loadUser = () => {
    const status = authService.userStatus();
    if (status !== 'loading' && status !== 'reloading') {
      authService.loadUser();
    }
    return waitForUser();
  };

  return loadUser().pipe(
    switchMap(isAuthenticated => isAuthenticated ? of(true) : of(loginUrl)),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return of(loginUrl);
      }

      return authService.refreshSession().pipe(
        switchMap(() => loadUser()),
        map(isAuthenticated => isAuthenticated ? true : loginUrl),
        catchError(() => of(loginUrl))
      );
    })
  );
};