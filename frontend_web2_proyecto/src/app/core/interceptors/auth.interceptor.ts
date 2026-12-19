import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Adjunta el JWT de la sesión activa en el encabezado Authorization.
 * El backend toma el id y el rol solo del token firmado (corrige D1).
 * Si la API rechaza el token con 401, cierra la sesión local y lleva a /login (D35).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const sesion = authService.obtenerSesion();

  if (!sesion) {
    return next(req);
  }

  const reqConHeaders = req.clone({
    setHeaders: {
      Authorization: `Bearer ${sesion.token}`
    }
  });

  return next(reqConHeaders).pipe(
    catchError((error: unknown) => {
      // change-password también responde 401 si la contraseña actual es incorrecta:
      // en ese caso la sesión sigue siendo válida
      const passwordIncorrecta =
        req.url.endsWith('/auth/change-password') && authService.tokenVigente();

      if (error instanceof HttpErrorResponse && error.status === 401 && !passwordIncorrecta) {
        authService.limpiarSesion();
        void router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};