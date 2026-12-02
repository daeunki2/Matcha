import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { NotificationService } from '../../shared/services/notification.service';

export const profileCompletionGuard: CanActivateChildFn = (childRoute) => {
  const authService = inject(AuthService);
  const notificationService = inject(NotificationService);
  const router = inject(Router);
  const user = authService.user();

  if (user?.profileCompleted || childRoute.routeConfig?.path === 'my_profile') {
    return true;
  }

  notificationService.showInfo("Complete your profile to gain access !")

  return router.createUrlTree(['/my_profile']);
};
