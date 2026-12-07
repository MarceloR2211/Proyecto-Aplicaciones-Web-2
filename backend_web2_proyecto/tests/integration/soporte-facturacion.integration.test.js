/**
 * Pruebas de integración del módulo de soporte, facturación y comprobantes
 * (sección 11.3) - Supertest.
 * Componentes integrados: rutas + authMiddleware/roleMiddleware + middleware de
 * subida (multer) + controladores + manejo de errores. Los modelos se reemplazan
 * por dobles de prueba; los archivos se guardan en una carpeta temporal.
 *
 * Verifican los defectos D9, D10 y D11 y los requisitos RNF-05 y RNF-07. El acceso
 * por dueño a tickets y facturas sigue el mismo criterio que RNF-03.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

jest.mock('../../src/config/db', () => ({ query: jest.fn(), connect: jest.fn() }));
jest.mock('../../src/models/ticket.model', () => ({
  crearTicket: jest.fn(),
  obtenerTicketPorId: jest.fn(),
  obtenerTicketsDelCliente: jest.fn(),
  obtenerTodosLosTickets: jest.fn(),
  actualizarEstadoTicket: jest.fn(),
  eliminarTicket: jest.fn(),
  agregarMensajeTicket: jest.fn(),
  obtenerMensajesPorTicket: jest.fn(),
}));
jest.mock('../../src/models/facturacion.model', () => ({
  obtenerFacturas: jest.fn(),
  obtenerFacturasDelCliente: jest.fn(),
  obtenerFacturaPorId: jest.fn(),
  actualizarEstadoYComprobante: jest.fn(),
}));

const request = require('supertest');
const app = require('../../src/app');
const TicketModel = require('../../src/models/ticket.model');
const FacturacionModel = require('../../src/models/facturacion.model');
const { firmarToken } = require('../../src/utils/jwt');

const bearer = (usuario) => ({ Authorization: `Bearer ${firmarToken(usuario)}` });
const cliente = { id: 5, rol: 'usuario' };
const otroCliente = { id: 8, rol: 'usuario' };
const admin = { id: 1, rol: 'admin' };

let carpetaSubidas;

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  carpetaSubidas = fs.mkdtempSync(path.join(os.tmpdir(), 'comprobantes-'));
  process.env.UPLOAD_DIR = carpetaSubidas;
});

afterAll(() => {
  fs.rmSync(carpetaSubidas, { recursive: true, force: true });
  delete process.env.UPLOAD_DIR;
});

describe('PI-07 · Subida de comprobantes (D9, RNF-05)', () => {
  const pdf = Buffer.from('%PDF-1.4\n% comprobante de prueba\n');

  test('sin token responde 401 y sin archivo responde 400', async () => {
    const sinToken = await request(app).post('/api/upload/comprobante').attach('comprobante', pdf, 'pago.pdf');
    expect(sinToken.status).toBe(401);

    const sinArchivo = await request(app).post('/api/upload/comprobante').set(bearer(cliente))
      .send({ nombreArchivo: '../../src/config/.env' });
    expect(sinArchivo.status).toBe(400);
  });

  test('guarda el PDF con un nombre generado por el servidor aunque el cliente envíe "../"', async () => {
    const res = await request(app).post('/api/upload/comprobante').set(bearer(cliente))
      .attach('comprobante', pdf, { filename: '../../../malicioso.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body.nombreArchivo).toMatch(/^[0-9a-f-]{36}\.pdf$/);
    expect(res.body.ruta).toBe(`/uploads/comprobantes/${res.body.nombreArchivo}`);
    expect(fs.existsSync(path.join(carpetaSubidas, res.body.nombreArchivo))).toBe(true);
    expect(fs.readdirSync(carpetaSubidas)).not.toContain('malicioso.pdf');
  });

  test('rechaza con 400 tipos no permitidos y archivos de más de 5 MB', async () => {
    const exe = await request(app).post('/api/upload/comprobante').set(bearer(cliente))
      .attach('comprobante', Buffer.from('MZ'), { filename: 'virus.exe', contentType: 'application/x-msdownload' });
    expect(exe.status).toBe(400);
    expect(exe.body.message).toMatch(/PDF, JPG o PNG/);

    const grande = await request(app).post('/api/upload/comprobante').set(bearer(cliente))
      .attach('comprobante', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'grande.pdf', contentType: 'application/pdf' });
    expect(grande.status).toBe(400);
    expect(grande.body.message).toMatch(/5 MB/);
  });
});

describe('PI-08 · Ciclo de vida de un ticket de soporte (D10; acceso por dueño como RNF-03)', () => {
  test('el cliente abre un ticket, otro cliente no lo ve y el admin lo resuelve', async () => {
    const ticket = { id: 30, usuario_id: 5, estado: 'abierto', titulo: 'Sin internet' };
    TicketModel.crearTicket.mockResolvedValue(ticket);
    TicketModel.obtenerTicketPorId.mockResolvedValue(ticket);
    TicketModel.actualizarEstadoTicket.mockResolvedValue({ ...ticket, estado: 'resuelto' });

    const creado = await request(app).post('/api/tickets').set(bearer(cliente))
      .send({ titulo: 'Sin internet', descripcion: 'Desde ayer', prioridad: 'alta' });
    expect(creado.status).toBe(201);

    const prioridadMala = await request(app).post('/api/tickets').set(bearer(cliente))
      .send({ titulo: 'x', descripcion: 'y', prioridad: 'urgentisima' });
    expect(prioridadMala.status).toBe(400);

    const ajeno = await request(app).get('/api/tickets/30').set(bearer(otroCliente));
    expect(ajeno.status).toBe(403);

    const clienteCambiaEstado = await request(app).put('/api/tickets/30/estado').set(bearer(cliente))
      .send({ estado: 'cerrado' });
    expect(clienteCambiaEstado.status).toBe(403);

    const resuelto = await request(app).put('/api/tickets/30/estado').set(bearer(admin))
      .send({ estado: 'resuelto' });
    expect(resuelto.status).toBe(200);
    expect(resuelto.body.ticket.estado).toBe('resuelto');
  });
});

describe('PI-09 · Facturas: acceso por dueño y validación de estado (D10; acceso por dueño como RNF-03)', () => {
  test('un cliente no ve facturas ajenas ni puede marcarlas como pagadas', async () => {
    FacturacionModel.obtenerFacturaPorId.mockResolvedValue({ id: 70, usuario_id: 5, estado: 'pendiente' });

    expect((await request(app).get('/api/facturas/70').set(bearer(cliente))).status).toBe(200);
    expect((await request(app).get('/api/facturas/70').set(bearer(otroCliente))).status).toBe(403);
    expect((await request(app).put('/api/facturas/70').set(bearer(cliente)).send({ estado: 'pagado' })).status).toBe(403);
  });

  test('el admin no puede guardar un estado inválido', async () => {
    const res = await request(app).put('/api/facturas/70').set(bearer(admin)).send({ estado: 'regalado' });
    expect(res.status).toBe(400);
    expect(FacturacionModel.actualizarEstadoYComprobante).not.toHaveBeenCalled();
  });
});

describe('PI-10 · Los errores de la base de datos no llegan al cliente (D11, RNF-07)', () => {
  test('responde 500 con un mensaje genérico y sin detalles de PostgreSQL', async () => {
    const errorBD = new Error('column "comprobante_pdf" of relation "facturas" does not exist');
    FacturacionModel.obtenerFacturas.mockRejectedValue(errorBD);
    TicketModel.obtenerTodosLosTickets.mockRejectedValue(errorBD);

    for (const ruta of ['/api/facturas/admin/todas', '/api/tickets/admin/todos']) {
      const res = await request(app).get(ruta).set(bearer(admin));
      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: true, message: 'Error interno del servidor' });
    }
  });
});
