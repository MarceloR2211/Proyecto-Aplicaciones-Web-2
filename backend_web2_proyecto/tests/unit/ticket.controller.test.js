/**
 * PU-13 a PU-18 · TicketController (módulo de soporte técnico)
 * Técnicas: partición de equivalencia (prioridad/estado válidos e inválidos)
 * y tabla de decisión para el acceso (rol × dueño del ticket).
 */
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

const TicketModel = require('../../src/models/ticket.model');
const ctrl = require('../../src/controllers/ticket.controller');
const { crearRes } = require('../helpers/http');

const cliente = { id: 5, rol: 'usuario' };
const otroCliente = { id: 8, rol: 'usuario' };
const admin = { id: 1, rol: 'admin' };
const ticketDe5 = { id: 30, usuario_id: 5, estado: 'abierto' };

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('crearTicket', () => {
  test('PU-13: rechaza con 400 si falta título/descripción o la prioridad no es baja, media o alta (D10)', async () => {
    const casos = [
      { titulo: '', descripcion: 'Sin internet' },
      { titulo: 'Caída', descripcion: 'Sin internet', prioridad: 'urgente' },
    ];
    for (const body of casos) {
      const res = crearRes();
      await ctrl.crearTicket({ body, usuario: cliente }, res);
      expect(res.status).toHaveBeenCalledWith(400);
    }
    expect(TicketModel.crearTicket).not.toHaveBeenCalled();
  });

  test('PU-14: crea el ticket a nombre del usuario del token y responde 201', async () => {
    TicketModel.crearTicket.mockResolvedValue({ id: 31, usuario_id: 5 });
    const res = crearRes();

    await ctrl.crearTicket({ body: { titulo: 'Caída', descripcion: 'Sin internet', prioridad: 'alta' }, usuario: cliente }, res);

    expect(TicketModel.crearTicket).toHaveBeenCalledWith(5, 'Caída', 'Sin internet', 'alta');
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe('obtenerTicketPorId (tabla de decisión rol × dueño)', () => {
  test.each([
    ['inexistente', null, cliente, 404],
    ['de otro cliente', ticketDe5, otroCliente, 403],
    ['propio', ticketDe5, cliente, 200],
    ['cualquiera siendo admin', ticketDe5, admin, 200],
  ])('PU-15: ticket %s → %s', async (_caso, ticket, usuario, esperado) => {
    TicketModel.obtenerTicketPorId.mockResolvedValue(ticket);
    const res = crearRes();
    await ctrl.obtenerTicketPorId({ params: { ticketId: '30' }, usuario }, res);
    expect(res.status).toHaveBeenCalledWith(esperado);
  });
});

describe('actualizarEstadoTicket y eliminarTicket', () => {
  test('PU-16: estado inválido → 400; ticket inexistente → 404; válido → 200', async () => {
    let res = crearRes();
    await ctrl.actualizarEstadoTicket({ params: { ticketId: '30' }, body: { estado: 'archivado' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);

    TicketModel.actualizarEstadoTicket.mockResolvedValueOnce(null);
    res = crearRes();
    await ctrl.actualizarEstadoTicket({ params: { ticketId: '99' }, body: { estado: 'resuelto' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);

    TicketModel.actualizarEstadoTicket.mockResolvedValueOnce({ ...ticketDe5, estado: 'resuelto' });
    res = crearRes();
    await ctrl.actualizarEstadoTicket({ params: { ticketId: '30' }, body: { estado: 'resuelto' } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('PU-17: eliminar responde 404 si no existe y 200 si se borró', async () => {
    TicketModel.eliminarTicket.mockResolvedValueOnce(null).mockResolvedValueOnce(ticketDe5);
    let res = crearRes();
    await ctrl.eliminarTicket({ params: { ticketId: '99' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
    res = crearRes();
    await ctrl.eliminarTicket({ params: { ticketId: '30' } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

describe('mensajes del ticket', () => {
  test('PU-18: un admin que responde un ticket abierto lo pasa a en_proceso', async () => {
    TicketModel.obtenerTicketPorId.mockResolvedValue(ticketDe5);
    TicketModel.agregarMensajeTicket.mockResolvedValue({ id: 1, mensaje: 'Revisando' });
    const res = crearRes();

    await ctrl.enviarMensajeTicket({ params: { ticketId: '30' }, body: { mensaje: 'Revisando' }, usuario: admin }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(TicketModel.actualizarEstadoTicket).toHaveBeenCalledWith('30', 'en_proceso');
  });

  test('PU-19: mensaje vacío → 400; ticket ajeno → 403 al escribir y al leer', async () => {
    let res = crearRes();
    await ctrl.enviarMensajeTicket({ params: { ticketId: '30' }, body: { mensaje: '   ' }, usuario: cliente }, res);
    expect(res.status).toHaveBeenCalledWith(400);

    TicketModel.obtenerTicketPorId.mockResolvedValue(ticketDe5);
    res = crearRes();
    await ctrl.enviarMensajeTicket({ params: { ticketId: '30' }, body: { mensaje: 'Hola' }, usuario: otroCliente }, res);
    expect(res.status).toHaveBeenCalledWith(403);

    res = crearRes();
    await ctrl.listarMensajesTicket({ params: { ticketId: '30' }, usuario: otroCliente }, res);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(TicketModel.agregarMensajeTicket).not.toHaveBeenCalled();
    expect(TicketModel.obtenerMensajesPorTicket).not.toHaveBeenCalled();
  });

  test('PU-20: el dueño lee su conversación y el cliente lista solo sus tickets', async () => {
    TicketModel.obtenerTicketPorId.mockResolvedValue(ticketDe5);
    TicketModel.obtenerMensajesPorTicket.mockResolvedValue([{ id: 1 }]);
    let res = crearRes();
    await ctrl.listarMensajesTicket({ params: { ticketId: '30' }, usuario: cliente }, res);
    expect(res.json).toHaveBeenCalledWith({ error: false, mensajes: [{ id: 1 }] });

    TicketModel.obtenerTicketsDelCliente.mockResolvedValue([ticketDe5]);
    res = crearRes();
    await ctrl.obtenerTicketsDelCliente({ usuario: cliente }, res);
    expect(TicketModel.obtenerTicketsDelCliente).toHaveBeenCalledWith(5);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

describe('errores internos (D11)', () => {
  test('PU-21: ninguna operación devuelve al cliente el mensaje de PostgreSQL', async () => {
    const errorBD = new Error('relation "public.tickets" does not exist');
    for (const fn of Object.keys(TicketModel)) {
      TicketModel[fn].mockRejectedValue(errorBD);
    }
    const llamadas = [
      ['crearTicket', { body: { titulo: 'a', descripcion: 'b' }, usuario: cliente }],
      ['obtenerTicketPorId', { params: { ticketId: '1' }, usuario: cliente }],
      ['obtenerTicketsDelCliente', { usuario: cliente }],
      ['obtenerTodosLosTickets', {}],
      ['actualizarEstadoTicket', { params: { ticketId: '1' }, body: { estado: 'cerrado' } }],
      ['eliminarTicket', { params: { ticketId: '1' } }],
      ['enviarMensajeTicket', { params: { ticketId: '1' }, body: { mensaje: 'x' }, usuario: cliente }],
      ['listarMensajesTicket', { params: { ticketId: '1' }, usuario: cliente }],
    ];
    for (const [fn, req] of llamadas) {
      const res = crearRes();
      await ctrl[fn](req, res);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].message).not.toMatch(/relation|public\./);
    }
  });
});
