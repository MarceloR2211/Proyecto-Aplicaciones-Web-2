const FacturacionModel = require('../models/facturacion.model');
const { responderErrorInterno } = require('../utils/errores');

// Valores permitidos por la restricción CHECK de la tabla facturas (D10)
const ESTADOS_FACTURA = ['pendiente', 'pagado', 'vencido'];

const obtenerFacturas = async (req, res) => {
    try {
        const facturas = await FacturacionModel.obtenerFacturas();
        return res.status(200).json({ error: false, facturas });
    } catch (error) {
        return responderErrorInterno(res, 'facturas.obtenerFacturas', error);
    }
};

const obtenerFacturasDelCliente = async (req, res) => {
    try {
        const usuarioId = req.usuario.id; 
        const facturas = await FacturacionModel.obtenerFacturasDelCliente(usuarioId);
        return res.status(200).json({ error: false, facturas });
    } catch (error) {
        return responderErrorInterno(res, 'facturas.obtenerFacturasDelCliente', error);
    }
};

const obtenerFacturaPorId = async (req, res) => {
    const { facturaId } = req.params;
    try {
        const factura = await FacturacionModel.obtenerFacturaPorId(facturaId);
        if (!factura) {
            return res.status(404).json({ error: true, message: 'La factura no existe.' });
        }
        if (req.usuario.rol === 'usuario' && factura.usuario_id !== req.usuario.id) {
            return res.status(403).json({ error: true, message: 'Acceso denegado.' });
        }
        return res.status(200).json({ error: false, factura });
    } catch (error) {
        return responderErrorInterno(res, 'facturas.obtenerFacturaPorId', error);
    }
};  

const actualizarEstadoYComprobante = async (req, res) => {
    const { facturaId } = req.params;
    const { estado, nombreComprobante } = req.body;

    if (!ESTADOS_FACTURA.includes(estado)) {
        return res.status(400).json({
            error: true,
            message: 'El estado debe ser pendiente, pagado o vencido.'
        });
    }

    try {
        const facturaActualizada = await FacturacionModel.actualizarEstadoYComprobante(facturaId, estado, nombreComprobante);
        if (!facturaActualizada) {
            return res.status(404).json({ error: true, message: 'Factura no encontrada.' });
        }
        return res.status(200).json({ error: false, factura: facturaActualizada });
    } catch (error) {
        return responderErrorInterno(res, 'facturas.actualizarEstadoYComprobante', error);
    }
};

module.exports = {
    obtenerFacturas,
    obtenerFacturasDelCliente,
    obtenerFacturaPorId,
    actualizarEstadoYComprobante
};