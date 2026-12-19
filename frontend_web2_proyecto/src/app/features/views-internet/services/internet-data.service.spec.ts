import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { DatosCliente } from '../models/metrica.model';
import { InternetDataService } from './internet-data.service';

describe('InternetDataService', () => {
  let servicio: InternetDataService;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    servicio = TestBed.inject(InternetDataService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('pide el panel a /dashboard/client y tolera a un cliente sin contrato', () => {
    let datos: DatosCliente | undefined;
    servicio.getDatosCliente().subscribe((d) => (datos = d));
    servidor.expectOne(`${environment.apiUrl}/dashboard/client`).flush({
      error: false,
      dashboard: { servicio: { estado: 'sin_contrato' }, facturas: [{ id: 1, monto: '59.90' }], tickets: [] }
    });

    expect(datos?.servicio.plan).toBe('Sin plan contratado');
    expect(datos?.facturas[0].monto).toBe(59.9);
  });

  it('envía el comprobante como archivo en el campo "comprobante"', () => {
    const archivo = new File(['%PDF-1.4'], 'pago.pdf', { type: 'application/pdf' });
    servicio.subirComprobantePago(7, archivo).subscribe();

    const { request } = servidor.expectOne(`${environment.apiUrl}/upload/comprobante`);
    expect(request.body).toBeInstanceOf(FormData);
    expect((request.body.get('comprobante') as File).name).toBe('pago.pdf');
    expect(request.body.get('facturaId')).toBe('7');
  });

  it('muestra una lista vacía si el catálogo falla', () => {
    let total = -1;
    servicio.getPlanes().subscribe((planes) => (total = planes.length));
    servidor
      .expectOne(`${environment.apiUrl}/planes`)
      .flush({ error: true }, { status: 500, statusText: 'Error' });

    expect(total).toBe(0);
  });
});
