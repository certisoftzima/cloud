const assert=require('node:assert/strict'),{render}=require('./diario-planilla.js');
const certificados=[{id:'CR-1',estado:'APROBADO',peaje:'A',cuentaAhorro:'123456',detalle:[{fechaRecaudo:'2026-12-15',totalEntregado:100,totalIpRev:10},{fechaRecaudo:'2026-12-14',totalEntregado:999,totalIpRev:0}]},{id:'CR-2',estado:'APROBADO',peaje:'B',detalle:[{fechaRecaudo:'2026-12-15',totalEntregado:200,totalIpRev:20}]},{id:'CR-ANULADO',estado:'ANULADO',peaje:'A',detalle:[{fechaRecaudo:'2026-12-15',totalEntregado:9999,totalIpRev:0}]}];
const html=render(certificados,'2026-12-15','',{usuario:'<admin>',consultado:'15/12/2026'});
for(const text of ['REPORTE DIARIO DE RECAUDO','CONSOLIDADO POR PEAJE','CR-1','CR-2','123456','&lt;admin&gt;'])assert(html.includes(text));
assert(!html.includes('CR-ANULADO'));assert(!html.includes('999'));assert(html.includes('330'));assert(html.includes('300'));assert(html.includes('30'));
const filtered=render(certificados,'2026-12-15','A');assert(filtered.includes('CR-1'));assert(!filtered.includes('CR-2'));assert(filtered.includes('110'));
const empty=render([],'2026-12-15');assert.equal((empty.match(/class="blank-row"/g)||[]).length,5);assert(empty.includes('Sin movimientos certificados'));assert(empty.includes('TOTAL GENERAL CONSOLIDADO'));
console.log('OK: daily certificate detail, source accounts, toll subtotals, totals, date filters, annulments, escaping and printable blank sheet.');
