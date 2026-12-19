import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, delay, of } from 'rxjs';
import { Comentario } from '../../models/comentario.model';
import { InternetDataService } from '../../services/internet-data.service';
import { DashboardAdminComponent } from './dashboard-admin';

const RESENA = {
  id: 1,
  usuario: 'cliente',
  texto: 'Muy buen servicio',
  estado: 'pendiente',
  estrellas: 5
} as Comentario;

// Responde en otro turno, como una petición HTTP real
const luego = <T>(valor: () => T): Observable<T> =>
  new Observable<T>((obs) => of(valor()).pipe(delay(5)).subscribe(obs));

describe('DashboardAdminComponent', () => {
  it('quita de la pantalla la reseña ya moderada', async () => {
    let pendientes = [RESENA];
    TestBed.configureTestingModule({
      imports: [DashboardAdminComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        {
          provide: InternetDataService,
          useValue: {
            getMetricasAdmin: () => luego(() => undefined),
            getPlanes: () => luego(() => []),
            getUsers: () => luego(() => []),
            getTicketsAdmin: () => luego(() => []),
            getConsultas: () => luego(() => []),
            getComentariosPendientes: () => luego(() => pendientes),
            actualizarEstadoComentario: () =>
              luego(() => {
                pendientes = [];
                return { error: false };
              })
          }
        }
      ]
    });

    const fixture = TestBed.createComponent(DashboardAdminComponent);
    const pantalla = fixture.nativeElement as HTMLElement;
    const esperar = async () => {
      await new Promise((listo) => setTimeout(listo, 40));
      await fixture.whenStable();
    };
    fixture.componentInstance.setTab('comentarios');
    await esperar();
    expect(pantalla.textContent).toContain('Muy buen servicio');

    fixture.componentInstance.moderarComentario(1, 'aprobado');
    await esperar();
    expect(pantalla.textContent).not.toContain('Muy buen servicio');
  });
});
