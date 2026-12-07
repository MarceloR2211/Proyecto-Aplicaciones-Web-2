// Escribe la tabla de cobertura de Jest en el resumen del job de GitHub Actions.
// Uso: node resumen-cobertura.js <ruta a coverage-summary.json>
const fs = require('node:fs');

const archivo = process.argv[2];
const { total } = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const filas = ['lines', 'statements', 'branches', 'functions']
  .map((m) => `| ${m} | ${total[m].covered}/${total[m].total} | ${total[m].pct} % |`)
  .join('\n');

const resumen = `### Cobertura del backend (Jest)\n\n| Métrica | Cubierto | % |\n|---|---|---|\n${filas}\n`;
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumen);
}
console.log(resumen);
