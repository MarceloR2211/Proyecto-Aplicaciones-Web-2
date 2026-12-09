const { verificarToken, extraerToken } = require('../utils/jwt');

/**
 * Middleware de autenticación con JWT (corrige D1).
 * La identidad y el rol se obtienen SOLO del token firmado por el servidor.
 * Las cabeceras x-usuario-id / x-usuario-rol que usaba la versión anterior
 * ya no se leen: enviarlas no otorga ningún permiso.
 */
const authMiddleware = (req, res, next) => {
    const token = extraerToken(req);

    if (!token) {
        return res.status(401).json({
            error: true,
            message: 'Usuario no autenticado'
        });
    }

    try {
        req.usuario = verificarToken(token);
        return next();
    } catch {
        return res.status(401).json({
            error: true,
            message: 'Sesión inválida o vencida. Inicie sesión nuevamente.'
        });
    }
};

/**
 * Variante opcional: si llega un token válido identifica al usuario,
 * y si no llega token continúa como visitante (sin req.usuario).
 * Se usa en el registro público para saber si quien registra es un admin (D2).
 */
const authOpcional = (req, res, next) => {
    const token = extraerToken(req);
    if (!token) {
        return next();
    }
    return authMiddleware(req, res, next);
};

module.exports = authMiddleware;
module.exports.authOpcional = authOpcional;
