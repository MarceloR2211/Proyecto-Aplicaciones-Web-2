/**
 * PU-10 · UsuariosController.actualizarUsuario
 * Técnica: partición de equivalencia sobre el rol (válido / no válido).
 */
jest.mock('../../src/models/usuarios.model', () => ({ actualizarUsuarioYContrato: jest.fn() }));

const Model = require('../../src/models/usuarios.model');
const { actualizarUsuario } = require('../../src/controllers/usuarios.controller');
const { crearRes } = require('../helpers/http');

const datos = { username: 'cliente1', dni: '12345678', nombre_completo: 'Cliente Uno', email: 'c1@mail.com' };

describe('UsuariosController.actualizarUsuario', () => {
  test('PU-10: rechaza con 400 un rol que no es admin ni usuario', async () => {
    const res = crearRes();

    await actualizarUsuario({ params: { id: '5' }, body: { ...datos, rol: 'superadmin' } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(Model.actualizarUsuarioYContrato).not.toHaveBeenCalled();
  });
});
