/**
 * PU-26 a PU-28 · Capa de datos de tickets y facturación
 * Se reemplaza el pool de PostgreSQL por un doble de prueba para verificar que
 * los valores del usuario viajan SIEMPRE como parámetros ($1, $2, ...) y nunca
 * concatenados en el SQL (prevención de inyección SQL; ISO/IEC 25010, Seguridad: integridad), y que los
 * modelos devuelven null cuando no hay filas.
 */
jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const pool = require('../../src/config/db');
const TicketModel = require('../../src/models/ticket.model');
const FacturacionModel = require('../../src/models/facturacion.model');

const ataque = "1; DROP TABLE public.usuarios; --";

const sqlNoContiene = (texto) => {
  for (const [sql] of pool.query.mock.calls) {
    expect(sql).not.toContain(texto);
  }
};

describe('Consultas parametrizadas', () => {
  test('PU-26: los métodos de tickets envían los datos del usuario como parámetros', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 1 }] });

    await TicketModel.crearTicket(5, ataque, 'desc', 'alta');
    await TicketModel.obtenerTicketPorId(ataque);
    await TicketModel.obtenerTicketsDelCliente(5);
    await TicketModel.obtenerTodosLosTickets();
    await TicketModel.actualizarEstadoTicket(ataque, 'cerrado');
    await TicketModel.eliminarTicket(ataque);
    await TicketModel.agregarMensajeTicket(30, 5, ataque);
    await TicketModel.obtenerMensajesPorTicket(30);

    expect(pool.query).toHaveBeenCalledTimes(8);
    expect(pool.query.mock.calls[0][1]).toEqual([5, ataque, 'desc', 'alta']);
    expect(pool.query.mock.calls[4][1]).toEqual(['cerrado', ataque]);
    sqlNoContiene('DROP TABLE');
  });

  test('PU-27: los métodos de facturación envían los datos como parámetros', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 70 }] });

    await FacturacionModel.obtenerFacturas();
    await FacturacionModel.obtenerFacturasDelCliente(ataque);
    await FacturacionModel.obtenerFacturaPorId(ataque);
    await FacturacionModel.actualizarEstadoYComprobante(70, 'pagado', ataque);
    await FacturacionModel.obtenerContratosActivos();
    const existe = await FacturacionModel.verificarFacturaMesActual(5, 12, 2026);
    await FacturacionModel.crearFacturaAutomatica(5, 79.9, '2027-01-10');

    expect(pool.query.mock.calls[3][1]).toEqual(['pagado', ataque, 70]);
    expect(existe).toBe(true);
    sqlNoContiene('DROP TABLE');
  });

  test('PU-28: devuelven null (o false) cuando la consulta no encuentra filas', async () => {
    pool.query.mockResolvedValue({ rows: [] });

    expect(await TicketModel.obtenerTicketPorId(999)).toBeNull();
    expect(await TicketModel.actualizarEstadoTicket(999, 'cerrado')).toBeNull();
    expect(await TicketModel.eliminarTicket(999)).toBeNull();
    expect(await FacturacionModel.obtenerFacturaPorId(999)).toBeNull();
    expect(await FacturacionModel.actualizarEstadoYComprobante(999, 'pagado', null)).toBeNull();
    expect(await FacturacionModel.verificarFacturaMesActual(5, 12, 2026)).toBe(false);
    expect(await FacturacionModel.crearFacturaAutomatica(5, 79.9, '2027-01-10')).toBeNull();
  });
});
