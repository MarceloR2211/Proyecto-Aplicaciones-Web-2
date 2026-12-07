/**
 * Registra el comprobante recibido por upload.middleware (corrige D9).
 * La ruta devuelta usa el nombre generado por el servidor, no el del cliente.
 */
const subirComprobante = (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            error: true,
            message: 'Debe adjuntar el comprobante en el campo "comprobante".'
        });
    }

    return res.status(201).json({
        error: false,
        mensaje: 'Comprobante registrado correctamente',
        nombreArchivo: req.file.filename,
        ruta: `/uploads/comprobantes/${req.file.filename}`,
    });
};

module.exports = {
    subirComprobante
};
