import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Adjunta el JWT de la sesión activa en el encabezado Authorization.
 * El backend toma el id y el rol solo del token firmado (corrige D1).
 * Si el token venció (401), limpia la sesión y vuelve al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const sesion = authService.obtenerSesion();

  const peticion = sesion
    ? req.clone({ setHeaders: { Authorization: `Bearer ${sesion.token}` } })
    : req;

  return next(peticion).pipe(
    catchError((err: HttpErrorResponse) => {
      // En estas rutas, 401 significa contraseña incorrecta y no sesión vencida
      const validaPassword =
        req.url.endsWith('/auth/login') || req.url.endsWith('/auth/change-password');

      if (err.status === 401 && !validaPassword) {
        authService.limpiarSesion();
        router.navigate(['/login']);
      }

      return throwError(() => err);
    })
  );
};
