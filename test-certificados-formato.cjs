const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const core = require('./certificados-core.js');
const template = require('./certificados-plantilla.js');
const ExcelJS = require('./assets/vendor/exceljs.min.js');
const pdf = require('./assets/vendor/pdf.min.js');
pdf.GlobalWorkerOptions.workerSrc = path.join(__dirname, 'assets/vendor/pdf.worker.min.js');

async function main() {
  const source = fs.readFileSync(path.join(__dirname, 'assets/templates/certificacion-recaudo.xlsx'));
  const original = new ExcelJS.Workbook(); await original.xlsx.load(source);
  const sheet = original.worksheets[0];
  const values = [[40225809,2182691],[33037403,1907297],[37359286,2122414],[47598604,2616796],[42322931,2362969],[42007856,2349144]];
  const days = values.map(([totalEntregado,totalIpRev],i)=>({fechaRecaudo:'2026-11-'+(27+i%3),peaje:i<3?'PEAJE FRAGUA':'PEAJE ZARAGOZA',cuentaAhorro:'69000005276',fechaAbono:'2026-12-01',totalEntregado,totalIpRev}));
  assert.equal(sheet.getCell('F10').value,null,'Static template must not contain sample financial data');
  assert.equal(sheet.getCell('I16').value,null);
  const fixture = [[
    'CENTRO DE EFECTIVO Fecha: 01/12/2026', 'INFORME ENTRADAS DIARIAS POR CLIENTE',
    'BANCOLOMBIA S A', 'AUTOPISTAS DEL NORDESTE SAS', 'A: 30/11/2026',
    'ENTRADAS Planillas del : 30/11/2026',
    '317800931 PEAJE FRAGUA 0 0 0 0 3 8 5 20.832.000 2.900 0 116.834.900',
    '317800935 PEAJE DE ZARAGOZA 0 0 0 0 2 10 6 25.244.000 14.300 0 139.258.300',
    'TOTALES 0 0 0 0 5 18 11 46.076.000 17.200 0 256.093.200',
    'Novedad Informativa: Divergencia en cierre de malote.', 'Sucursal : PEAJE FRAGUA'
  ]];
  let report = core.parseTransportPages(fixture);
  assert.equal(report.total, 256093200);
  assert.equal(core.compare(report, days).status, 'TOTALES COINCIDEN · CON NOVEDADES');
  const changed = days.map(d => ({...d})); changed[0].totalEntregado++;
  assert.equal(core.compare(report, changed).rows[0].difference, -1);
  assert.equal(core.compare(report, days.slice(0, 3)).errors.length > 0, true, 'An extra station must not pass');
  const future = days.map(d => ({...d, fechaRecaudo: '2026-12-01'}));
  assert.throws(() => core.compare(report, future), /duplicados/);
  assert(core.compare(report,[{...days[0],fechaRecaudo:'2026-12-01'}]).errors.some(e=>e.includes('posterior')));
  assert.throws(() => core.compare(report, [{...days[0], totalIpRev: NaN}]), /importes/);
  assert.throws(() => core.parseTransportPages([fixture[0].filter(l => !l.startsWith('317800935'))]), /total de control/);
  assert.throws(() => core.parseTransportPages([[...fixture[0].slice(0,8), fixture[0][6], ...fixture[0].slice(8)]]), /duplicada/);
  assert.throws(() => core.parseTransportPages([[]]), /reconoce/);
  assert.equal(core.station('Peaje de Zaragoza'), 'ZARAGOZA');
  assert.equal(core.station('PEAJE FRAGUA'), 'FRAGUA');
  assert.throws(() => core.date('31/11/2026'), /Fecha inválida/);
  assert.throws(() => core.amount('12,345.67'), /ambiguo/);

  // Optional integration against the actual PDF shared by the user.
  if (process.argv[2]) {
    const doc = await pdf.getDocument({data: new Uint8Array(fs.readFileSync(process.argv[2])), isEvalSupported: false, verbosity: 0}).promise;
    const pages = [];
    try { for (let i = 1; i <= doc.numPages; i++) pages.push(await (await doc.getPage(i)).getTextContent()); }
    finally { await doc.destroy(); }
    report = core.parseTransportPages(pages);
    assert.deepEqual(report.rows.map(r => r.total), [116834900, 139258300]);
    assert.equal(report.notices.length, 6);
    assert.equal(report.operationDate, '2026-11-30');
    assert.equal(report.reportDate, '2026-12-01');
    assert.equal(core.compare(report, days).errors.length, 0);
    console.log('OK: PDF real, 2 peajes, 6 novedades, total 256093200 y cruce con las seis filas del Excel.');
  }

  const certificate = {id:'CR-00000352', estado:'APROBADO', peaje:'Fragua + Zaragoza', detalle: days};
  assert.equal(template.orderedDays({...certificate,detalle:[{...days[0],cuentaAhorro:'11111111111'}]})[0].cuentaAhorro,'11111111111');
  assert.throws(()=>template.orderedDays({...certificate,detalle:[{...days[0],cuentaAhorro:'abc'}]}),/cuenta bancaria/);
  const wb = await template.createWorkbook(ExcelJS, source, certificate);
  const buffer = await wb.xlsx.writeBuffer();
  const roundtrip = new ExcelJS.Workbook(); await roundtrip.xlsx.load(buffer);
  const s = roundtrip.worksheets[0];
  assert.equal(s.getCell('F8').value, 'RECAUDO TOTAL');
  assert.equal(s.getCell('G8').value, 'IP/REV');
  assert.equal(s.getCell('H8').value, 'EFECTIVO');
  assert.equal(s.getCell('F16').value.result, 256093200);
  assert.equal(s.getCell('H16').value.result, 242551889);
  assert.equal(s.getCell('G16').value.result, 13541311);
  assert.equal(s.getCell('B6').value, 'RESUMEN DE RECAUDOS  CR-00000352');
  assert.equal(s.getCell('D3').value, 'AUTOPISTA DEL NORDESTE S.A.S.');
  assert.equal(s.getCell('D4').value, '900793991-0');
  for(const row of [20,21,22])assert.equal(s.getCell('B'+row).value,null);
  for(const row of [23,25,26,27])assert.equal(s.getCell('B'+row).value,sheet.getCell('B'+row).value,'Conservar firma inferior');
  assert.equal(s.getCell('I16').value, null);
  assert.equal(s.getCell('F10').value.formula, 'SUM(G10:H10)');
  assert.equal(s.getCell('F10').value.result, 42408500);
  assert.equal(s.getCell('G10').value, 2182691);
  assert.equal(s.getCell('H10').value, 40225809);
  assert.equal(s.getCell('B10').value.toISOString().slice(0,10), '2026-11-27');
  assert.equal(s.getCell('E10').value.toISOString().slice(0,10), '2026-12-01');
  assert.equal(s.getCell('F10').numFmt, sheet.getCell('F10').numFmt);
  assert.equal(s.getColumn(2).width, sheet.getColumn(2).width);
  assert.equal(s.getRow(2).height, sheet.getRow(2).height);
  // Downloading a certificate must preserve the original printed form.
  for (let row=2; row<=27; row++) {
    assert.equal(s.getRow(row).height, sheet.getRow(row).height, `Original height at row ${row}`);
    for (let col=2; col<=8; col++) {
      const actual=s.getCell(row,col), expected=sheet.getCell(row,col);
      for (const property of ['font','fill','border','alignment']) {
        assert.deepEqual(actual[property], expected[property], `Original ${property} at ${actual.address}`);
      }
    }
  }
  assert.equal(s.getImages().length,1,'Only the logo is retained');
  assert.equal(s.pageSetup.orientation, 'portrait');
  assert.equal(s.pageSetup.printArea, 'B2:H27');
  assert.deepEqual([...s.model.merges].sort(), [...sheet.model.merges].sort());
  const short = await template.createWorkbook(ExcelJS, source, {...certificate, detalle: days.slice(0,1)});
  assert.equal(short.worksheets[0].getCell('F11').value, null, 'No historic sample values in unused rows');
  assert.equal(short.worksheets[0].getCell('F16').value.result, 42408500);
  assert.equal(short.worksheets[0].getCell('H16').value.result, 40225809);
  await assert.rejects(template.createWorkbook(ExcelJS, source, {...certificate, detalle:[...days, days[0]]}), /duplicadas/);
  const extended=await template.createWorkbook(ExcelJS,source,{...certificate,detalle:[...days,{...days[0],peaje:'Otro',concesion:'Otra concesion',nitConcesion:'123456789-0'}]});assert.equal(extended.worksheets[0].getCell('F17').value.result,298501700);
  await assert.rejects(template.createWorkbook(ExcelJS, source, {...certificate, estado:'BORRADOR'}), /aprueba/);
  if (process.argv[3]) {fs.mkdirSync(process.argv[3],{recursive:true});fs.writeFileSync(path.join(process.argv[3], 'certificado-prueba.xlsx'), buffer);}
  console.log('OK: plantilla, fechas, concesión, NIT, fórmulas con resultados guardados, estilos, logos, impresión y filas vacías.');
}
main().catch(e => {console.error(e); process.exitCode = 1;});
