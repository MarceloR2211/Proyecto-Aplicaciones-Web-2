// Configuración de ESLint para el backend (Node.js + Express, CommonJS)
// Proyecto Final de Calidad de Software - análisis estático (sección 12)
const js = require('@eslint/js');
const globals = require('globals');
const security = require('eslint-plugin-security');

module.exports = [
  js.configs.recommended,
  security.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      // Errores probables
      'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }],
      'eqeqeq': ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'warn',
      // Mantenibilidad
      'complexity': ['warn', 10],
      'max-depth': ['warn', 3],
      'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-params': ['warn', 4],
      // Buenas prácticas
      'no-console': 'warn',
      'consistent-return': 'warn',
      'no-return-await': 'warn',
    },
  },
  {
    // Pruebas automatizadas (Jest + Supertest)
    files: ["tests/**/*.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      "max-lines-per-function": "off", // los bloques describe() agrupan varios casos
      "no-console": "off",
    },
  },
];
