const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const tests = fs.readdirSync(__dirname).filter(name => /^test-.*\.cjs$/.test(name) && name !== 'test-reportes-excel.cjs').sort();
let failures = 0;
for (const test of tests) {
  const result = spawnSync(process.execPath, [path.join(__dirname, test)], {encoding: 'utf8'});
  console.log(`${result.status === 0 ? 'OK' : 'FALLO'} ${test}`);
  if (result.status !== 0) {
    failures++;
    console.error(result.error?.message || result.stderr || result.stdout);
  }
}
console.log(`${tests.length - failures}/${tests.length} pruebas correctas.`);
console.log('La integración de Excel con navegador requiere: node test-reportes-excel.cjs "ruta/al/archivo.xlsx"');
process.exitCode = failures ? 1 : 0;
