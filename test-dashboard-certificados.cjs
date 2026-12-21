const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {resumen,variacion} = require('./dashboard-certificados-core');
const rows = [
  {id:'a',estado:'APROBADO',fechaDesde:'2025-12-31',fechaHasta:'2026-01-02',peaje:'A',totalRecaudoTransbank:100},
  {id:'b',estado:'APROBADO',fechaHasta:'2026-02-01',peaje:'A',totalRecaudoTransbank:150},
  {id:'c',estado:'APROBADO',fechaHasta:'2026-02-01',peaje:'B',totalRecaudoTransbank:50},
  {id:'d',estado:'ANULADO',fechaHasta:'2026-02-01',peaje:'A',totalRecaudoTransbank:999},
];
assert.equal(resumen(rows,2026,'').total,300);
assert.equal(resumen(rows,2026,'A').total,250);
assert.equal(resumen(rows,2025,'').total,0);
assert.equal(resumen([],2026,'').total,0);
assert.equal(resumen(rows,2026,'').meses[1].cantidad,2);
assert.deepEqual(variacion(150,100),{diferencia:50,porcentaje:50});
assert.deepEqual(variacion(50,100),{diferencia:-50,porcentaje:-50});
assert.equal(variacion(100,0).porcentaje,null);
const source = fs.readFileSync(__dirname+'/code.gs','utf8');
const ctx = vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})}});
vm.runInContext(source,ctx);ctx.getSpreadsheet_=()=>({getSheetByName:()=>null});
ctx.obtenerContextoUsuario_ = () => ({ok:true,sesion:{rol:'JEFE',usuario:'jefe'}});
ctx.tienePermiso_ = (_sesion, permiso) => permiso === 'panel';
ctx.leerRegistrosIpRev_ = () => { throw Error('No debe consultar IPREV'); };
ctx.leerCertificadosRecaudo_ = () => [{ID:'a',ESTADO:'APROBADO',FECHA_DESDE:'2026-01-01',FECHA_HASTA:'2026-01-02',TOTAL_RECAUDO_TRANSBANK:100,DETALLE_JSON:'[]'}];
ctx.normalizeDateString_ = value => String(value || '');
const response = ctx.listarCertificadosRecaudo_({soloCertificados:'true'});
assert.equal(response.ok,true);
assert.equal(response.rows[0].totalRecaudoTransbank,100);
for(const name of ['dashboard-certificados.js','dashboard-certificados-core.js']) new vm.Script(fs.readFileSync(__dirname+'/'+name,'utf8'));
const html = fs.readFileSync(__dirname+'/dashboard.html','utf8');
assert(!html.includes('planilla.html'));
console.log('OK: certificados aprobados, filtros, cruce de año, variaciones, cero anterior y consulta sin IPREV.');
