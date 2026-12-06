/**
 * PU-01 a PU-03 · roleMiddleware
 * Técnica: partición de equivalencia sobre el rol del usuario
 * (rol permitido / rol no permitido / sin usuario).
 */
const roleMiddleware = require('../../src/middlewares/role.middleware');
const { crearRes } = require('../helpers/http');

describe('roleMiddleware', () => {
  test('PU-01: deja pasar a un usuario cuyo rol está permitido', () => {
    const req = { usuario: { id: 1, rol: 'admin' } };
    const res = crearRes();
    const next = jest.fn();

    roleMiddleware(['admin'])(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('PU-02: responde 403 si el rol no está permitido', () => {
    const req = { usuario: { id: 2, rol: 'usuario' } };
    const res = crearRes();
    const next = jest.fn();

    roleMiddleware(['admin'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('PU-03: responde 401 si no hay usuario autenticado', () => {
    const req = {};
    const res = crearRes();
    const next = jest.fn();

    roleMiddleware(['admin', 'usuario'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
