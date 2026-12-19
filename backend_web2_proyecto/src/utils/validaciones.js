/**
 * Validaciones de los datos de una cuenta (corrige D33 y D34).
 * Cada función devuelve el mensaje de error, o null si los datos son válidos.
 */
const PASSWORD_MIN = 6;
const EMAIL_MAX = 100; // usuarios.email es VARCHAR(100)
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const esPasswordValida = (valor) => typeof valor === 'string' && valor.length >= PASSWORD_MIN;

const esEmailValido = (valor) =>
    typeof valor === 'string' && valor.length <= EMAIL_MAX && FORMATO_EMAIL.test(valor);

const validarRegistro = ({ username, password, nombre_completo, email }) => {
    if (!username || !password || !nombre_completo || !email) {
        return 'Los campos username, password, nombre completo y email son estrictamente obligatorios.';
    }
    if (!esPasswordValida(password)) {
        return `La contraseña debe ser un texto de al menos ${PASSWORD_MIN} caracteres.`;
    }
    if (!esEmailValido(email)) {
        return 'El correo electrónico no es válido.';
    }
    return null;
};

const validarCambioPassword = ({ currentPassword, newPassword, confirmPassword }) => {
    if (!currentPassword || !newPassword || !confirmPassword) {
        return 'Todos los campos son obligatorios.';
    }
    if (typeof currentPassword !== 'string') {
        return 'La contraseña actual debe ser un texto.';
    }
    if (!esPasswordValida(newPassword)) {
        return `La nueva contraseña debe ser un texto de al menos ${PASSWORD_MIN} caracteres.`;
    }
    if (newPassword !== confirmPassword) {
        return 'La nueva contraseña y la confirmación no coinciden.';
    }
    return null;
};

module.exports = { validarRegistro, validarCambioPassword };
