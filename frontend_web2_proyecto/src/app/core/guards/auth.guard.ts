import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Verifica que exista una sesión activa (guardada tras el login)
 * y que su token no haya vencido (D35).
 * Si no hay sesión, redirige a /login.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.verificarSesion()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};