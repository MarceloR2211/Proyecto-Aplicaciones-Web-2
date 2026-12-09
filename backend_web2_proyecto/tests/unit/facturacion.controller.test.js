/**
 * PU-22 a PU-24 · FacturacionController
 * Técnicas: partición de equivalencia del estado de pago y tabla de decisión
 * del acceso (rol × dueño de la factura).
 */
jest.mock('../../src/models/facturacion.model', () => ({
  obtenerFacturas: jest.fn(),
  obtenerFacturasDelCliente: jest.fn(),
  obtenerFacturaPorId: jest.fn(),
  actualizarEstadoYComprobante: jest.fn(),
}));

const FacturacionModel = require('../../src/models/facturacion.model');
const ctrl = require('../../src/controllers/facturacion.controller');
const { crearRes } = require('../helpers/http');

const facturaDe5 = { id: 70, usuario_id: 5, monto: 79.9, estado: 'pendiente' };

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('obtenerFacturaPorId (tabla de decisión rol × dueño)', () => {
  test.each([
    ['inexistente', null, { id: 5, rol: 'usuario' }, 404],
    ['de otro cliente', facturaDe5, { id: 8, rol: 'usuario' }, 403],
    ['propia', facturaDe5, { id: 5, rol: 'usuario' }, 200],
    ['cualquiera siendo admin', facturaDe5, { id: 1, rol: 'admin' }, 200],
  ])('PU-22: factura %s → %s', async (_caso, factura, usuario, esperado) => {
    FacturacionModel.obtenerFacturaPorId.mockResolvedValue(factura);
    const res = crearRes();
    await ctrl.obtenerFacturaPorId({ params: { facturaId: '70' }, usuario }, res);
    expect(res.status).toHaveBeenCalledWith(esperado);
  });
});

describe('actualizarEstadoYComprobante', () => {
  test('PU-23: estado fuera de pendiente/pagado/vencido → 400 sin llegar a la BD (D10)', async () => {
    for (const estado of ['anulado', undefined, 'PAGADO']) {
      const res = crearRes();
      await ctrl.actualizarEstadoYComprobante({ params: { facturaId: '70' }, body: { estado } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
    }
    expect(FacturacionModel.actualizarEstadoYComprobante).not.toHaveBeenCalled();
  });

  test('PU-24: pagado con comprobante → 200; factura inexistente → 404', async () => {
    FacturacionModel.actualizarEstadoYComprobante
      .mockResolvedValueOnce({ ...facturaDe5, estado: 'pagado' })
      .mockResolvedValueOnce(null);

    let res = crearRes();
    await ctrl.actualizarEstadoYComprobante({ params: { facturaId: '70' }, body: { estado: 'pagado', nombreComprobante: 'a.pdf' } }, res);
    expect(FacturacionModel.actualizarEstadoYComprobante).toHaveBeenCalledWith('70', 'pagado', 'a.pdf');
    expect(res.status).toHaveBeenCalledWith(200);

    res = crearRes();
    await ctrl.actualizarEstadoYComprobante({ params: { facturaId: '99' }, body: { estado: 'pagado' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('listados y errores internos (D11)', () => {
  test('PU-25: admin lista todas, cliente solo las suyas; un fallo de BD responde 500 genérico', async () => {
    FacturacionModel.obtenerFacturas.mockResolvedValue([facturaDe5]);
    FacturacionModel.obtenerFacturasDelCliente.mockResolvedValue([facturaDe5]);
    let res = crearRes();
    await ctrl.obtenerFacturas({}, res);
    expect(res.status).toHaveBeenCalledWith(200);
    res = crearRes();
    await ctrl.obtenerFacturasDelCliente({ usuario: { id: 5, rol: 'usuario' } }, res);
    expect(FacturacionModel.obtenerFacturasDelCliente).toHaveBeenCalledWith(5);

    const errorBD = new Error('new row for relation "facturas" violates check constraint "facturas_estado_check"');
    FacturacionModel.obtenerFacturas.mockRejectedValue(errorBD);
    FacturacionModel.actualizarEstadoYComprobante.mockRejectedValue(errorBD);
    for (const [fn, req] of [
      ['obtenerFacturas', {}],
      ['actualizarEstadoYComprobante', { params: { facturaId: '70' }, body: { estado: 'pagado' } }],
    ]) {
      res = crearRes();
      await ctrl[fn](req, res);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].message).not.toMatch(/constraint|relation/);
    }
  });
});
