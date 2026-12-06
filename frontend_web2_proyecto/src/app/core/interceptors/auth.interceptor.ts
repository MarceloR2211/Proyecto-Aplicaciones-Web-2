import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Adjunta el JWT de la sesión activa en el encabezado Authorization.
 * El backend toma el id y el rol solo del token firmado (corrige D1).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const sesion = authService.obtenerSesion();

  if (!sesion) {
    return next(req);
  }

  const reqConHeaders = req.clone({
    setHeaders: {
      Authorization: `Bearer ${sesion.token}`
    }
  });

  return next(reqConHeaders);
};