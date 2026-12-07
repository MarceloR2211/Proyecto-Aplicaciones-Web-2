/**
 * Manejo uniforme de errores internos (corrige D11).
 * El detalle técnico (mensaje de PostgreSQL, pila, etc.) se registra solo en
 * el servidor; al cliente se le devuelve un mensaje genérico, para no revelar
 * nombres de tablas, restricciones ni consultas.
 */
const responderErrorInterno = (res, contexto, error, mensaje = 'Error interno del servidor.') => {
    // eslint-disable-next-line no-console
    console.error(`[${contexto}]`, error);
    return res.status(500).json({ error: true, message: mensaje });
};

module.exports = { responderErrorInterno };
