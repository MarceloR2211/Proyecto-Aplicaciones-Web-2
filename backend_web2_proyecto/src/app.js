const express = require('express');
const cors = require('cors');

// Importar rutas unificadas y corregidas
const authRoutes = require('./routes/auth.routes');
const usuariosRoutes = require('./routes/usuarios.routes'); // Absorbió clientes.routes
const dashboardRoutes = require('./routes/dashboard.routes');
const consultasRoutes = require('./routes/consultas.routes');
const planesRoutes = require('./routes/planes.routes');
const comentariosRoutes = require('./routes/comentarios.routes');
const ticketRoutes = require('./routes/ticket.routes');
const facturacionRoutes = require('./routes/facturacion.routes');
const uploadRoutes = require('./routes/upload.routes');

/**
 * Configuración de la aplicación Express.
 * Este módulo solo arma la app y la exporta: no abre el puerto ni inicia el cron,
 * para que las pruebas (Supertest) puedan usarla sin levantar el servidor.
 * El arranque real está en server.js.
 */
const app = express();

// No anunciar la tecnología del servidor en la cabecera X-Powered-By (D23, SonarQube S5689)
app.disable('x-powered-by');

// CORS: el origen permitido se toma de la variable de entorno (D16)
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
    credentials: true
}));

// Middlewares globales
app.use(express.json());

// Ruta de salud del servidor (Health Check)
app.get('/', (req, res) => {
    res.send('Servidor funcionando');
});

// Montar rutas con sus respectivos prefijos API
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/consultas', consultasRoutes);
app.use('/api/planes', planesRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/facturas', facturacionRoutes);
app.use('/api/upload', uploadRoutes);

module.exports = app;
