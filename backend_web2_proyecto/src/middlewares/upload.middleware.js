const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');

/**
 * Recepción del comprobante de pago (corrige D9).
 * - Se recibe un archivo real (multipart/form-data, campo "comprobante").
 * - El nombre en disco lo genera el servidor (UUID): el nombre que envía el
 *   cliente nunca se usa para armar rutas, así que "../" no tiene efecto.
 * - Solo se aceptan PDF, JPG y PNG de hasta 5 MB (RNF-05).
 */
const TIPOS_PERMITIDOS = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
};
const TAMANO_MAXIMO = 5 * 1024 * 1024;

const directorioComprobantes = () =>
    process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads', 'comprobantes');

const almacenamiento = multer.diskStorage({
    destination: (req, file, cb) => {
        const destino = directorioComprobantes();
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- ruta fijada por configuración del servidor
        fs.mkdirSync(destino, { recursive: true });
        cb(null, destino);
    },
    filename: (req, file, cb) => {
        cb(null, `${crypto.randomUUID()}${TIPOS_PERMITIDOS[file.mimetype]}`);
    },
});

const filtroTipo = (req, file, cb) => {
    if (Object.hasOwn(TIPOS_PERMITIDOS, file.mimetype)) {
        return cb(null, true);
    }
    const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname);
    error.message = 'Tipo de archivo no permitido. Solo se aceptan PDF, JPG o PNG.';
    return cb(error);
};

const subida = multer({
    storage: almacenamiento,
    fileFilter: filtroTipo,
    limits: { fileSize: TAMANO_MAXIMO, files: 1 },
}).single('comprobante');

// Envuelve multer para responder 400 con un mensaje claro en vez de un 500
const recibirComprobante = (req, res, next) => {
    subida(req, res, (error) => {
        if (!error) {
            return next();
        }
        if (error instanceof multer.MulterError) {
            const message = error.code === 'LIMIT_FILE_SIZE'
                ? 'El archivo supera el tamaño máximo de 5 MB.'
                : error.message;
            return res.status(400).json({ error: true, message });
        }
        return next(error);
    });
};

module.exports = { recibirComprobante, TIPOS_PERMITIDOS, TAMANO_MAXIMO };
