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
  coverageReporters: ['text', 'text-summary', 'lcov', 'html', 'json-summary'],
  setupFiles: ['<rootDir>/tests/setup.js'],
  clearMocks: true,
  // Umbral mínimo de cobertura (meta TSP / DoD): si baja, `npm run test:coverage` falla y el pipeline de CI se detiene
  coverageThreshold: {
    global: { lines: 60, statements: 60, branches: 50, functions: 50 },
  },
};
