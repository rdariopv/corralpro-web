import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SubscriptionStateService } from '../services/subscription-state.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const subscriptionState = inject(SubscriptionStateService);
  const token = authService.getToken();
  const authReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        if (
          err.status === 401 &&
          !req.url.includes('/auth/') &&
          !req.url.includes('/admin/') &&
          !req.url.includes('/superadmin/')
        ) {
          subscriptionState.reset();
          authService.logout();
        } else if (err.status === 402) {
          subscriptionState.markLocked(err.error?.whatsappUrl, err.error?.message);
        }
      }
      return throwError(() => err);
    })
  );
};
