const Model = require('../models/auth.models');
const { comparePassword, hashPassword } = require('../utils/bcrypt');
const { firmarToken } = require('../utils/jwt');

/**
 * Controlador para el inicio de sesión con Bcrypt
 */
const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ 
            error: true,
            message: 'El usuario y la contraseña son requeridos.' 
        });
    }

    try {
        const user = await Model.buscarPorUsername(username);

        if (!user) {
            return res.status(401).json({ 
                error: true,
                message: 'Usuario o contraseña incorrectos.'
            });
        }

        // COMPARACIÓN CON BCRYPT
        const passwordMatch = await comparePassword(password, user.password);
        
        if (!passwordMatch) {
            return res.status(401).json({ 
                error: true,
                message: 'Usuario o contraseña incorrectos.'
            });
        }

        const mustChangePassword = user.primer_login === 1;

        // Token firmado: el rol ya no lo decide el cliente (D1, D7)
        const token = firmarToken(user);

        return res.status(200).json({ 
            error: false,
            message: 'Inicio de sesión exitoso.',
            token,
            user: {
                id: user.id,
                username: user.username,
                nombre_completo: user.nombre_completo,
                rol: user.rol,
                mustChangePassword: mustChangePassword
            }
        });
    } catch (error) {
        console.error('Error en el inicio de sesión:', error);
        return res.status(500).json({ 
            error: true,
            message: 'Error interno del servidor.' 
        });
    }
};

/**
 * Controlador para cambiar la contraseña (corrige D3).
 * Solo cambia la contraseña del usuario autenticado (id del token) y exige
 * la contraseña actual. El campo "username" del cuerpo ya no se usa.
 */
const changePassword = async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({ error: true, message: 'Todos los campos son obligatorios.' });
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ error: true, message: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }

    if (newPassword !== confirmPassword) {
        return res.status(400).json({ error: true, message: 'La nueva contraseña y la confirmación no coinciden.' });
    }

    try {
        const user = await Model.buscarPorId(req.usuario.id);

        if (!user) {
            return res.status(404).json({ error: true, message: 'Usuario no encontrado.' });
        }

        const passwordActualCorrecta = await comparePassword(currentPassword, user.password);
        if (!passwordActualCorrecta) {
            return res.status(401).json({ error: true, message: 'La contraseña actual es incorrecta.' });
        }

        // ENCRIPTACIÓN CON BCRYPT
        const passwordHash = await hashPassword(newPassword);
        const userUpdated = await Model.actualizarPasswordPorId(req.usuario.id, passwordHash);

        return res.status(200).json({ 
            error: false,
            message: 'Contraseña actualizada exitosamente.',
            redirectTo: userUpdated.rol === 'admin' ? '/admin/dashboard' : '/user/dashboard'
        });
    } catch (error) {
        console.error('Error al cambiar la contraseña:', error);
        return res.status(500).json({
            error: true,
            message: 'Error interno del servidor al actualizar la seguridad.'
        });
    }
};

/**
 * Cierre de sesión. El JWT no se guarda en el servidor: el cliente debe
 * descartarlo y el token deja de ser válido al cumplir su vigencia.
 */
const logout = (req, res) => {
    return res.status(200).json({
        error: false,
        message: 'Sesión finalizada correctamente.',
        clearToken: true,
        redirectTo: '/login'
    });
};

module.exports = { login, changePassword, logout };