/**
 * Permite el acceso solo al dueño del recurso o a un administrador (corrige D4).
 * Compara el parámetro de ruta (por defecto :id) con el id del token.
 * Debe usarse después de authMiddleware.
 */
const propietarioOAdmin = (parametro = 'id') => (req, res, next) => {
    const { usuario } = req;
    const idSolicitado = Number(req.params[parametro]);

    if (usuario.rol === 'admin' || usuario.id === idSolicitado) {
        return next();
    }

    return res.status(403).json({
        error: true,
        message: 'Acceso denegado: solo puedes consultar tu propia información.'
    });
};

module.exports = propietarioOAdmin;
