const express = require('express');
const router = express.Router();

// Importación desestructurada limpia del controlador unificado
const { 
    listarUsuarios, 
    obtenerPorId, 
    obtenerPorRol, 
    crearUsuario, 
    actualizarUsuario, 
    eliminarUsuario,
    obtenerContratosUsuario
} = require('../controllers/usuarios.controller');

const authMiddleware = require('../middlewares/auth.middleware');
const { authOpcional } = require('../middlewares/auth.middleware');
const propietarioOAdmin = require('../middlewares/propietario.middleware');
const roleMiddleware = require('../middlewares/role.middleware');

/**
 * Rutas Unificadas de Gestión de Usuarios y Clientes
 * Prefijo global recomendado en app.js: /api/usuarios
 */

// 1. Registro: público para clientes; solo un admin con token puede crear otro admin (D2)
router.post('/', authOpcional, crearUsuario);

// 2. Rutas administrativas restringidas (Requieren autenticación y rol de 'admin')
router.get('/', authMiddleware, roleMiddleware(['admin']), listarUsuarios);
router.get('/rol/:rol', authMiddleware, roleMiddleware(['admin']), obtenerPorRol);
router.put('/:id', authMiddleware, roleMiddleware(['admin']), actualizarUsuario);
router.delete('/:id', authMiddleware, roleMiddleware(['admin']), eliminarUsuario);

// 3. Perfil y contratos: solo el dueño o un administrador (D4)
router.get('/:id', authMiddleware, propietarioOAdmin('id'), obtenerPorId);
router.get('/:id/contratos', authMiddleware, propietarioOAdmin('id'), obtenerContratosUsuario);

module.exports = router;