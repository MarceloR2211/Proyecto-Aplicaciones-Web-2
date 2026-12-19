import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  RegistroUsuarioRequest,
  RegistroUsuarioResponse,
  SesionActiva,
  Usuario
} from '../models/auth.model';

const SESION_KEY = 'isp_sesion';
const USUARIO_KEY = 'isp_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // Estado reactivo de sesión, inicializado desde localStorage
  private readonly usuarioSignal = signal<Usuario | null>(this.leerUsuarioGuardado());
  readonly usuarioActual = this.usuarioSignal.asReadonly();
  readonly estaAutenticado = computed(() => this.usuarioSignal() !== null);

  login(credenciales: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.baseUrl}/auth/login`, credenciales)
      .pipe(
        tap((res) => {
          if (!res.error) {
            this.guardarSesion({ token: res.token }, res.user);
          }
        })
      );
  }

  registrar(datos: RegistroUsuarioRequest): Observable<RegistroUsuarioResponse> {
    return this.http.post<RegistroUsuarioResponse>(`${this.baseUrl}/usuarios`, datos);
  }

  changePassword(datos: ChangePasswordRequest): Observable<ChangePasswordResponse> {
    return this.http.post<ChangePasswordResponse>(
      `${this.baseUrl}/auth/change-password`,
      datos
    );
  }

  logout(): Observable<LogoutResponse> {
    return this.http.post<LogoutResponse>(`${this.baseUrl}/auth/logout`, {}).pipe(
      tap(() => this.limpiarSesion())
    );
  }

  // ===== Manejo de sesión en localStorage =====

  guardarSesion(sesion: SesionActiva, usuario: Usuario): void {
    localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
    localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario));
    this.usuarioSignal.set(usuario);
  }

  obtenerSesion(): SesionActiva | null {
    const raw = localStorage.getItem(SESION_KEY);
    if (!raw) {
      return null;
    }
    const sesion = JSON.parse(raw) as Partial<SesionActiva>;
    // Sesiones guardadas con el formato anterior (sin token) ya no son válidas
    return sesion.token ? { token: sesion.token } : null;
  }

  /** Indica si hay un token guardado y todavía no vence (D35). */
  tokenVigente(): boolean {
    const token = this.obtenerSesion()?.token;
    return !!token && this.leerVencimiento(token) > Date.now();
  }

  /** Cierra la sesión local si el token venció. Devuelve true si sigue activa. */
  verificarSesion(): boolean {
    if (this.usuarioSignal() !== null && !this.tokenVigente()) {
      this.limpiarSesion();
    }
    return this.usuarioSignal() !== null;
  }

  // Solo lee la fecha de vencimiento; la firma la verifica el backend
  private leerVencimiento(token: string): number {
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const { exp } = JSON.parse(atob(payload)) as { exp?: number };
      return (exp ?? 0) * 1000;
    } catch {
      return 0;
    }
  }

  private leerUsuarioGuardado(): Usuario | null {
    if (!this.tokenVigente()) {
      localStorage.removeItem(SESION_KEY);
      localStorage.removeItem(USUARIO_KEY);
      return null;
    }
    const raw = localStorage.getItem(USUARIO_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  }

  limpiarSesion(): void {
    localStorage.removeItem(SESION_KEY);
    localStorage.removeItem(USUARIO_KEY);
    this.usuarioSignal.set(null);
  }
}