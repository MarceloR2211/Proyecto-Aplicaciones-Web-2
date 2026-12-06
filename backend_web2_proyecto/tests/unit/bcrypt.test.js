/**
 * PU-04 · utilidades de contraseña (bcrypt)
 * Técnica: partición de equivalencia (contraseña correcta / incorrecta).
 */
const { hashPassword, comparePassword } = require('../../src/utils/bcrypt');

describe('utils/bcrypt', () => {
  test('PU-04: el hash no guarda la contraseña en claro y solo coincide con la original', async () => {
    const hash = await hashPassword('Secreta123*');

    expect(hash).not.toBe('Secreta123*');
    await expect(comparePassword('Secreta123*', hash)).resolves.toBe(true);
    await expect(comparePassword('otraClave', hash)).resolves.toBe(false);
  });
});
