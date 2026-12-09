// Configuración de Jest - Proyecto Final de Calidad de Software (sección 11)
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',      // solo arranca el servidor
    '!src/crear_admin.js', // script manual de datos de prueba
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],
  setupFiles: ['<rootDir>/tests/setup.js'],
  clearMocks: true,
};
