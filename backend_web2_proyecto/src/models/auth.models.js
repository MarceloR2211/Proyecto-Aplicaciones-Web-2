const pool = require('../config/db');

/**
 * Busca un usuario por su username
 */
const buscarPorUsername = async (username) => {
    const queryText = 'SELECT * FROM public.usuarios WHERE username = $1';
    const result = await pool.query(queryText, [username]);
    return result.rows.length > 0 ? result.rows[0] : null;
};

/**
 * Busca un usuario por su id (incluye el hash de la contraseña para verificarla)
 */
const buscarPorId = async (id) => {
    const queryText = 'SELECT id, username, password, rol FROM public.usuarios WHERE id = $1';
    const result = await pool.query(queryText, [id]);
    return result.rows.length > 0 ? result.rows[0] : null;
};

/**
 * Guarda el nuevo hash bcrypt de la contraseña y cambia primer_login a 0 (Falso).
 * Se identifica al usuario por su id (tomado del token), no por el username (D3).
 */
const actualizarPasswordPorId = async (id, passwordHash) => {
    const queryText = `
        UPDATE public.usuarios
        SET password = $1, primer_login = 0
        WHERE id = $2
        RETURNING id, rol;
    `;
    const result = await pool.query(queryText, [passwordHash, id]);
    return result.rowCount > 0 ? result.rows[0] : null;
};

module.exports = {
    buscarPorUsername,
    buscarPorId,
    actualizarPasswordPorId
};