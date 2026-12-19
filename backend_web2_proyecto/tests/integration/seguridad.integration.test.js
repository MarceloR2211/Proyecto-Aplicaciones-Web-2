/**
 * Pruebas de integración de seguridad (sección 11.3) - Supertest
 * Componentes integrados: rutas + authMiddleware/roleMiddleware/propietarioOAdmin
 * + controladores + utilidades JWT y bcrypt. Enfoque ascendente: la capa de
 * datos (modelos) se reemplaza por dobles de prueba con datos controlados.
 *
 * Verifican los requisitos RNF-01, RNF-03 y RNF-04 y los defectos D1 a D4, D23 y D32 a D34.
 */
jest.mock('../../src/config/db', () => ({ query: jest.fn(), connect: jest.fn() }));
jest.mock('../../src/models/auth.models', () => ({
  buscarPorUsername: jest.fn(),
  buscarPorId: jest.fn(),
  actualizarPasswordPorId: jest.fn(),
}));
jest.mock('../../src/models/usuarios.model', () => ({
  listarUsuarios: jest.fn(),
  obtenerPorId: jest.fn(),
  crearUsuario: jest.fn(),
  obtenerContratosPorUsuarioId: jest.fn(),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const AuthModel = require('../../src/models/auth.models');
const UsuariosModel = require('../../src/models/usuarios.model');
const { hashPassword } = require('../../src/utils/bcrypt');
const { firmarToken } = require('../../src/utils/jwt');

const tokenAdmin = () => firmarToken({ id: 1, rol: 'admin' });
const tokenCliente = (id = 5) => firmarToken({ id, rol: 'usuario' });
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('PI-01 · Inicio de sesión con JWT (RNF-01)', () => {
  test('el login correcto devuelve un JWT que da acceso a una ruta de administrador', async () => {
    AuthModel.buscarPorUsername.mockResolvedValue({
      id: 1, username: 'admin_pruebas', nombre_completo: 'Admin', rol: 'admin', primer_login: 0,
      password: await hashPassword('Admin123*'),
    });
    UsuariosModel.listarUsuarios.mockResolvedValue([{ id: 1 }, { id: 5 }]);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin_pruebas', password: 'Admin123*' });

    expect(login.status).toBe(200);
    expect(login.body.token).toEqual(expect.any(String));
    expect(login.body).not.toHaveProperty('simulatedSession');

    const lista = await request(app).get('/api/usuarios').set(bearer(login.body.token));
    expect(lista.status).toBe(200);
    expect(lista.body.usuarios).toHaveLength(2);
  });
});

describe('PI-02 · Las cabeceras x-usuario-* ya no otorgan permisos (D1)', () => {
  test('una petición con x-usuario-rol: admin y sin token es rechazada con 401', async () => {
    const res = await request(app)
      .get('/api/usuarios')
      .set('x-usuario-id', '1')
      .set('x-usuario-rol', 'admin');

    expect(res.status).toBe(401);
    expect(UsuariosModel.listarUsuarios).not.toHaveBeenCalled();
  });

  test('un cliente con token válido no se convierte en admin enviando x-usuario-rol', async () => {
    const res = await request(app)
      .get('/api/usuarios')
      .set(bearer(tokenCliente()))
      .set('x-usuario-rol', 'admin');

    expect(res.status).toBe(403);
  });
});

describe('PI-03 · Tokens inválidos (RNF-01)', () => {
  test('rechaza con 401 un token vencido', async () => {
    const vencido = jwt.sign({ sub: '1', rol: 'admin' }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/usuarios').set(bearer(vencido));
    expect(res.status).toBe(401);
  });

  test('rechaza con 401 un token firmado con otro secreto (token falsificado)', async () => {
    const falso = jwt.sign({ sub: '1', rol: 'admin' }, 'otro-secreto', { expiresIn: '1h' });
    const res = await request(app).get('/api/usuarios').set(bearer(falso));
    expect(res.status).toBe(401);
  });
});

describe('PI-04 · Registro público no permite crear administradores (D2, RNF-04)', () => {
  test('un visitante que envía rol "admin" queda registrado como "usuario"', async () => {
    UsuariosModel.crearUsuario.mockImplementation(async (u) => ({ id: 9, username: u.username, rol: u.rol }));

    const res = await request(app).post('/api/usuarios').send({
      username: 'intruso', password: 'Clave123', nombre_completo: 'Intruso', email: 'i@mail.com', rol: 'admin',
    });

    expect(res.status).toBe(201);
    expect(UsuariosModel.crearUsuario).toHaveBeenCalledWith(expect.objectContaining({ rol: 'usuario' }));
    expect(res.body.usuario.rol).toBe('usuario');
  });

  test('un administrador autenticado sí puede crear otro administrador', async () => {
    UsuariosModel.crearUsuario.mockImplementation(async (u) => ({ id: 10, username: u.username, rol: u.rol }));

    const res = await request(app).post('/api/usuarios').set(bearer(tokenAdmin())).send({
      username: 'admin2', password: 'Clave123', nombre_completo: 'Admin Dos', email: 'a2@mail.com', rol: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe('admin');
  });
});

describe('PI-05 · Cambio de contraseña solo del usuario autenticado (D3)', () => {
  test('ignora el username del cuerpo y cambia la contraseña del dueño del token', async () => {
    AuthModel.buscarPorId.mockResolvedValue({ id: 5, rol: 'usuario', password: await hashPassword('Actual123') });
    AuthModel.actualizarPasswordPorId.mockResolvedValue({ id: 5, rol: 'usuario' });

    const res = await request(app)
      .post('/api/auth/change-password')
      .set(bearer(tokenCliente(5)))
      .send({ username: 'admin_pruebas', currentPassword: 'Actual123', newPassword: 'Nueva123', confirmPassword: 'Nueva123' });

    expect(res.status).toBe(200);
    expect(AuthModel.actualizarPasswordPorId).toHaveBeenCalledWith(5, expect.any(String));
  });

  test('rechaza con 401 si la contraseña actual es incorrecta', async () => {
    AuthModel.buscarPorId.mockResolvedValue({ id: 5, rol: 'usuario', password: await hashPassword('Actual123') });

    const res = await request(app)
      .post('/api/auth/change-password')
      .set(bearer(tokenCliente(5)))
      .send({ currentPassword: 'NoEsLaMia', newPassword: 'Nueva123', confirmPassword: 'Nueva123' });

    expect(res.status).toBe(401);
    expect(AuthModel.actualizarPasswordPorId).not.toHaveBeenCalled();
  });
});

describe('PI-06 · Un cliente solo ve su propio perfil y contratos (D4, RNF-03)', () => {
  beforeEach(() => {
    UsuariosModel.obtenerPorId.mockImplementation(async (id) => ({ id: Number(id), dni: '12345678' }));
    UsuariosModel.obtenerContratosPorUsuarioId.mockResolvedValue([]);
  });

  test('el cliente 5 recibe 403 al pedir el perfil y los contratos del cliente 6', async () => {
    const perfil = await request(app).get('/api/usuarios/6').set(bearer(tokenCliente(5)));
    const contratos = await request(app).get('/api/usuarios/6/contratos').set(bearer(tokenCliente(5)));

    expect(perfil.status).toBe(403);
    expect(contratos.status).toBe(403);
    expect(UsuariosModel.obtenerPorId).not.toHaveBeenCalled();
  });

  test('el cliente 5 puede ver su propio perfil y el admin puede ver cualquiera', async () => {
    const propio = await request(app).get('/api/usuarios/5').set(bearer(tokenCliente(5)));
    const admin = await request(app).get('/api/usuarios/6').set(bearer(tokenAdmin()));

    expect(propio.status).toBe(200);
    expect(admin.status).toBe(200);
  });
});

describe('PI-11 · El servidor no revela la tecnología usada (D23)', () => {
  test('ni la ruta de salud ni una ruta protegida envían la cabecera X-Powered-By', async () => {
    const salud = await request(app).get('/');
    const protegida = await request(app).get('/api/usuarios');

    expect(salud.status).toBe(200);
    expect(protegida.status).toBe(401);
    expect(salud.headers['x-powered-by']).toBeUndefined();
    expect(protegida.headers['x-powered-by']).toBeUndefined();
  });
});

describe('PI-12 · El registro solo pasa al modelo los campos permitidos (D32)', () => {
  const registro = {
    username: 'cliente9', password: 'Clave123', nombre_completo: 'Cliente Nueve', email: 'c9@mail.com', dni: '12345678',
  };

  test('descarta primer_login y cualquier campo que no sea del formulario', async () => {
    UsuariosModel.crearUsuario.mockResolvedValue({ id: 9, username: 'cliente9', rol: 'usuario' });

    const res = await request(app).post('/api/usuarios').send({ ...registro, primer_login: 0, id: 1 });

    expect(res.status).toBe(201);
    const enviado = UsuariosModel.crearUsuario.mock.calls[0][0];
    expect(enviado).not.toHaveProperty('primer_login');
    expect(enviado).not.toHaveProperty('id');
    expect(enviado).toMatchObject({ username: 'cliente9', dni: '12345678', rol: 'usuario' });
    expect(enviado.password).not.toBe('Clave123');
  });
});

describe('PI-13 · El registro valida la contraseña y el correo (D33)', () => {
  const registro = { username: 'cliente9', password: 'Clave123', nombre_completo: 'Cliente Nueve', email: 'c9@mail.com' };

  test.each([
    ['contraseña de 1 carácter', { password: 'a' }],
    ['contraseña de 5 caracteres (límite inferior)', { password: 'abcde' }],
    ['contraseña numérica', { password: 12345678 }],
    ['correo sin arroba', { email: 'correo.com' }],
    ['correo sin dominio', { email: 'c9@mail' }],
    ['correo de más de 100 caracteres', { email: `${'a'.repeat(100)}@mail.com` }],
  ])('rechaza con 400: %s', async (_caso, cambio) => {
    const res = await request(app).post('/api/usuarios').send({ ...registro, ...cambio });

    expect(res.status).toBe(400);
    expect(UsuariosModel.crearUsuario).not.toHaveBeenCalled();
  });

  test('rechaza con 400 una petición sin cuerpo', async () => {
    const res = await request(app).post('/api/usuarios');
    expect(res.status).toBe(400);
  });

  test('acepta una contraseña de 6 caracteres (límite válido)', async () => {
    UsuariosModel.crearUsuario.mockResolvedValue({ id: 9 });
    const res = await request(app).post('/api/usuarios').send({ ...registro, password: 'abcdef' });
    expect(res.status).toBe(201);
  });
});

describe('PI-14 · El cambio de contraseña rechaza valores que no son texto (D34)', () => {
  test.each([
    ['newPassword numérica', { currentPassword: 'Actual123', newPassword: 12345678, confirmPassword: 12345678 }],
    ['currentPassword numérica', { currentPassword: 12345678, newPassword: 'Nueva123', confirmPassword: 'Nueva123' }],
  ])('responde 400 y no 500: %s', async (_caso, cuerpo) => {
    AuthModel.buscarPorId.mockResolvedValue({ id: 5, rol: 'usuario', password: await hashPassword('Actual123') });

    const res = await request(app).post('/api/auth/change-password').set(bearer(tokenCliente(5))).send(cuerpo);

    expect(res.status).toBe(400);
    expect(AuthModel.actualizarPasswordPorId).not.toHaveBeenCalled();
  });
});
