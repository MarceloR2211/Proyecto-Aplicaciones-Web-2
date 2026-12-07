/**
 * Manejo uniforme de errores internos (corrige D11).
 * El detalle técnico (mensaje de PostgreSQL, pila, etc.) se registra solo en
 * el servidor; al cliente se le devuelve un mensaje genérico (RNF-07), para no revelar
 * nombres de tablas, restricciones ni consultas.
 */
const responderErrorInterno = (res, contexto, error) => {
    // eslint-disable-next-line no-console
    console.error(`[${contexto}]`, error);
    return res.status(500).json({ error: true, message: 'Error interno del servidor' });
};

module.exports = { responderErrorInterno };
