import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Usuario } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

const USUARIO: Usuario = {
  id: 1,
  username: 'cliente',
  nombre_completo: 'Cliente',
  rol: 'usuario',
  mustChangePassword: false
};

describe('authInterceptor', () => {
  let http: HttpClient;
  let servidor: HttpTestingController;
  let auth: AuthService;
  let destinos: unknown[][];

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    servidor = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    destinos = [];
    TestBed.inject(Router).navigate = (ruta) => {
      destinos.push([...ruta]);
      return Promise.resolve(true);
    };
  });

  afterEach(() => {
    servidor.verify();
    localStorage.clear();
  });

  const responder401 = (url: string) => {
    http.get(url).subscribe({ error: () => undefined });
    servidor.expectOne(url).flush({ error: true }, { status: 401, statusText: 'Unauthorized' });
  };

  it('envía el token de la sesión y ninguna cabecera x-usuario', () => {
    auth.guardarSesion({ token: 'abc' }, USUARIO);
    http.get('/api/planes').subscribe();

    const { request } = servidor.expectOne('/api/planes');
    expect(request.headers.get('Authorization')).toBe('Bearer abc');
    expect(request.headers.has('x-usuario-rol')).toBe(false);
  });

  it('no envía Authorization sin sesión', () => {
    http.get('/api/planes').subscribe();
    expect(servidor.expectOne('/api/planes').request.headers.has('Authorization')).toBe(false);
  });

  it('con la sesión vencida limpia los datos y vuelve al login', () => {
    auth.guardarSesion({ token: 'vencido' }, USUARIO);
    responder401('/api/dashboard/client');

    expect(auth.estaAutenticado()).toBe(false);
    expect(auth.obtenerSesion()).toBeNull();
    expect(destinos).toEqual([['/login']]);
  });

  it('una contraseña actual incorrecta no cierra la sesión', () => {
    auth.guardarSesion({ token: 'abc' }, USUARIO);
    responder401('/api/auth/change-password');

    expect(auth.estaAutenticado()).toBe(true);
    expect(destinos).toEqual([]);
  });
});
