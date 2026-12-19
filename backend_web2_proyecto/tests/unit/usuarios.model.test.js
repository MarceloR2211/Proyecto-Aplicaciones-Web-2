/**
 * PU-29 · UsuariosModel.obtenerPorRol
 * Técnica: conjetura de errores (exposición de datos sensibles, D31).
 */
jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const pool = require('../../src/config/db');
const { obtenerPorRol } = require('../../src/models/usuarios.model');

describe('UsuariosModel.obtenerPorRol', () => {
  test('PU-29: no consulta la contraseña y envía el rol como parámetro', async () => {
    pool.query.mockResolvedValue({ rows: [{ id: 5, username: 'cliente1' }] });

    const usuarios = await obtenerPorRol('usuario');

    const [sql, valores] = pool.query.mock.calls[0];
    expect(sql).not.toMatch(/SELECT\s+\*/i);
    expect(sql).not.toMatch(/password/i);
    expect(valores).toEqual(['usuario']);
    expect(usuarios).toHaveLength(1);
  });
});
