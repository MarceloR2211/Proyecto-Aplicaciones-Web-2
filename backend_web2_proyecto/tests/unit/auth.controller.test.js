/**
 * PU-07 a PU-09 · AuthController.login
 * Técnica: partición de equivalencia (datos faltantes / usuario inexistente / contraseña incorrecta).
 */
jest.mock('../../src/models/auth.models', () => ({
  buscarPorUsername: jest.fn(),
  actualizarPassword: jest.fn(),
}));

const Model = require('../../src/models/auth.models');
const { hashPassword } = require('../../src/utils/bcrypt');
const { login } = require('../../src/controllers/auth.controller');
const { crearRes } = require('../helpers/http');

describe('AuthController.login', () => {
  test('PU-07: responde 400 si falta la contraseña y no consulta la base de datos', async () => {
    const res = crearRes();

    await login({ body: { username: 'cliente1' } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(Model.buscarPorUsername).not.toHaveBeenCalled();
  });

  test('PU-08: responde 401 si el usuario no existe', async () => {
    Model.buscarPorUsername.mockResolvedValue(null);
    const res = crearRes();

    await login({ body: { username: 'noexiste', password: 'x' } }, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('PU-09: responde 401 si la contraseña es incorrecta', async () => {
    Model.buscarPorUsername.mockResolvedValue({
      id: 5, username: 'cliente1', rol: 'usuario', primer_login: 0,
      password: await hashPassword('Correcta123'),
    });
    const res = crearRes();

    await login({ body: { username: 'cliente1', password: 'Incorrecta' } }, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });
});
