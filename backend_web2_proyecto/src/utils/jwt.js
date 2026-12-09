const jwt = require('jsonwebtoken');

/**
 * Utilidades de JSON Web Token (RNF-01).
 * El rol y el id del usuario viajan firmados dentro del token: el cliente
 * no puede modificarlos sin invalidar la firma (corrige D1).
 */
const ALGORITMO = 'HS256';

const obtenerSecreto = () => {
    const secreto = process.env.JWT_SECRET;
    if (!secreto) {
        throw new Error('Falta la variable de entorno JWT_SECRET (ver src/config/.env.example).');
    }
    return secreto;
};

/**
 * Genera un token firmado con el id y el rol del usuario.
 * Vigencia por defecto: 8 horas (configurable con JWT_EXPIRES_IN).
 */
const firmarToken = (usuario) => jwt.sign(
    { sub: String(usuario.id), rol: usuario.rol },
    obtenerSecreto(),
    { algorithm: ALGORITMO, expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
);

/**
 * Verifica la firma y la vigencia del token.
 * Devuelve { id, rol } o lanza un error si el token no es válido o venció.
 */
const verificarToken = (token) => {
    const payload = jwt.verify(token, obtenerSecreto(), { algorithms: [ALGORITMO] });
    return { id: Number(payload.sub), rol: payload.rol };
};

/**
 * Extrae el token del encabezado "Authorization: Bearer <token>".
 */
const extraerToken = (req) => {
    const encabezado = req.headers.authorization || '';
    const [tipo, token] = encabezado.split(' ');
    return tipo === 'Bearer' && token ? token : null;
};

module.exports = { firmarToken, verificarToken, extraerToken };
