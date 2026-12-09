const express = require("express");
const router = express.Router();
const uploadController = require("../controllers/upload.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { recibirComprobante } = require("../middlewares/upload.middleware");

// multipart/form-data con el archivo en el campo "comprobante" (D9)
router.post("/comprobante", authMiddleware, recibirComprobante, uploadController.subirComprobante);

module.exports = router;
