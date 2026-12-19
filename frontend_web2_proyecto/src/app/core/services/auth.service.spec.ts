import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { authGuard } from '../guards/auth.guard';
import { Usuario } from '../models/auth.model';
import { AuthService } from './auth.service';

const usuario: Usuario = {
  id: 5, username: 'cliente1', nombre_completo: 'Cliente Uno', rol: 'usuario', mustChangePassword: false
};

// Token con la forma de un JWT; el frontend solo lee la fecha de vencimiento (exp)
const crearToken = (segundos: number): string => {
  const exp = Math.floor(Date.now() / 1000) + segundos;
  return `e30.${btoa(JSON.stringify({ sub: '5', rol: 'usuario', exp }))}.firma`;
};

const guardar = (token?: string): void => {
  localStorage.setItem('isp_sesion', JSON.stringify(token ? { token } : { id: 5 }));
  localStorage.setItem('isp_usuario', JSON.stringify(usuario));
};

describe('Sesión del frontend (D35)', () => {
  const navigate = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } }
      ]
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('PF-01: recupera la sesión guardada si el token está vigente', () => {
    guardar(crearToken(3600));
    expect(TestBed.inject(AuthService).estaAutenticado()).toBe(true);
  });

  it.each([
    ['token vencido', crearToken(-10)],
    ['sesión antigua sin token', undefined],
    ['token mal formado', 'no-es-un-jwt']
  ])('PF-02: descarta la sesión guardada: %s', (_caso, token) => {
    guardar(token);
    expect(TestBed.inject(AuthService).estaAutenticado()).toBe(false);
    expect(localStorage.getItem('isp_usuario')).toBeNull();
  });

  it('PF-03: el guard bloquea la ruta si el token vence con la aplicación abierta', () => {
    guardar(crearToken(60));
    const servicio = TestBed.inject(AuthService);
    expect(servicio.estaAutenticado()).toBe(true);

    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 61_000);

    const permitido = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(permitido).toBe(false);
    expect(servicio.estaAutenticado()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('PF-04: un 401 de la API cierra la sesión y lleva a /login', () => {
    guardar(crearToken(3600));
    const servicio = TestBed.inject(AuthService);
    TestBed.inject(HttpClient).get('/api/tickets').subscribe({ error: () => undefined });

    const peticion = TestBed.inject(HttpTestingController).expectOne('/api/tickets');
    expect(peticion.request.headers.get('Authorization')).toMatch(/^Bearer /);
    peticion.flush({ error: true }, { status: 401, statusText: 'Unauthorized' });

    expect(servicio.estaAutenticado()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('PF-05: una contraseña actual incorrecta (401) no cierra una sesión vigente', () => {
    guardar(crearToken(3600));
    const servicio = TestBed.inject(AuthService);
    servicio
      .changePassword({ currentPassword: 'x', newPassword: 'Nueva123', confirmPassword: 'Nueva123' })
      .subscribe({ error: () => undefined });

    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/auth/change-password'))
      .flush({ error: true }, { status: 401, statusText: 'Unauthorized' });

    expect(servicio.estaAutenticado()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
