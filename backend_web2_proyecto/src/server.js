const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, 'config', '.env') });

const app = require('./app');

// Cron job de facturación automática (solo se inicia con el servidor real)
require('./cron/billingCron');

const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
