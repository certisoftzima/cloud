/* Fill the supplied ZI-F-RDO-50 template, preserving its layout. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./certificados-core.js'));
  else root.ZimaPlantillaCertificado = factory(root.ZimaCertificados);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core) {
  'use strict';
  function metadata(c) {
    const stations = [...new Set((c.detalle || []).map(d => core.station(d.peaje || c.peaje)))];
    if (!stations.length || stations.some(p => !['FRAGUA', 'ZARAGOZA'].includes(p))) throw Error('Falta configurar la concesión y el NIT para los peajes de este certificado.');
    return {concesion: 'AUTOPISTA DEL NORDESTE S.A.S', nit: '900793991-0'};
  }
  function orderedDays(c) {
    if (!c?.id || c.estado !== 'APROBADO') throw Error('Primero emite y aprueba el certificado.');
    if (!Array.isArray(c.detalle) || !c.detalle.length || c.detalle.length > 6) throw Error('La plantilla admite entre una y seis filas (hasta tres días y dos peajes).');
    const keys = new Set();
    const days = c.detalle.map(d => {
      const fecha = core.date(d.fechaRecaudo), abono = core.date(d.fechaAbono);
      const peaje = core.station(d.peaje || c.peaje), key = peaje + '|' + fecha;
      if (keys.has(key)) throw Error('Hay filas duplicadas en el certificado.');
      keys.add(key);
      const entregado = d.totalEntregado ?? d.totalRecaudo, iprev = d.totalIpRev;
      if (![entregado, iprev].every(n => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)) throw Error('El certificado tiene importes inválidos.');
      const cuenta = String(d.cuentaAhorro || c.cuentaAhorro || '').trim();
      if (!/^\d{6,20}$/.test(cuenta)) throw Error('El certificado tiene una cuenta bancaria incompleta.');
      if (['FRAGUA','ZARAGOZA'].includes(peaje) && cuenta!=='69000005276') throw Error('Fragua y Zaragoza comparten la cuenta 69000005276. Corrige el certificado desde el historial antes de descargarlo.');
      return {...d, peaje, fechaRecaudo: fecha, fechaAbono: abono, cuentaAhorro: cuenta, totalEntregado: entregado, totalIpRev: iprev};
    });
    return days.sort((a, b) => a.peaje.localeCompare(b.peaje) || a.fechaRecaudo.localeCompare(b.fechaRecaudo));
  }
  async function createWorkbook(ExcelJS, template, c) {
    const days = orderedDays(c), meta = metadata({...c, detalle: days});
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(template);
    const ws = wb.worksheets[0];
    ws.name = 'Certificado';
    ws.getCell('D3').value = meta.concesion;
    ws.getCell('D4').value = meta.nit;
    ws.getCell('B6').value = 'RESUMEN DE RECAUDOS  ' + c.id;
    ws.getCell('G7').value = null; // Old template contains an empty merged range.
    // La plantilla traía la zona de firma sin completar en las celdas usadas por ExcelJS.
    ws.getCell('B19').value = ' *Si en el termino de 72 horas no recibimos observaciones sobre los valores, se aceptan estos como definitivos.';
    ws.getCell('B20').value = 'Atentamente.';
    ws.getCell('B21').value = 'José M. Simancas T.';
    ws.getCell('B22').value = 'Responsable de Certificación · Jefe de Recaudo · Zima Seguridad Ltda.';
    // Remove the source's manual reconciliation cells outside the print area.
    for (let r = 1; r <= 45; r++) for (let col = 9; col <= 11; col++) ws.getCell(r, col).value = null;
    for (let r = 10; r <= 15; r++) for (let col = 2; col <= 8; col++) ws.getCell(r, col).value = null;
    days.forEach((d, i) => {
      const r = i + 10;
      ws.getCell('B' + r).value = new Date(d.fechaRecaudo + 'T00:00:00Z');
      ws.getCell('C' + r).value = 'PEAJE ' + d.peaje;
      ws.getCell('D' + r).value = d.cuentaAhorro;
      ws.getCell('D' + r).numFmt = '@';
      ws.getCell('E' + r).value = new Date(d.fechaAbono + 'T00:00:00Z');
      ws.getCell('F' + r).value = d.totalEntregado;
      ws.getCell('G' + r).value = d.totalIpRev;
      ws.getCell('H' + r).value = {formula: `SUM(F${r}:G${r})`, result: d.totalEntregado + d.totalIpRev};
      ['B', 'E'].forEach(col => {ws.getCell(col + r).numFmt = 'dd-mmm-yy';});
    });
    ['F', 'G', 'H'].forEach(col => {
      const total = days.reduce((s, d) => s + (col === 'F' ? d.totalEntregado : col === 'G' ? d.totalIpRev : d.totalEntregado + d.totalIpRev), 0);
      ws.getCell(col + '16').value = {formula: `SUM(${col}10:${col}15)`, result: total};
    });
    // Template dimensions and printing match the supplied portrait form.
    ws.pageSetup = {...ws.pageSetup, orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1, printArea: 'B2:H45'};
    ws.views = [{showGridLines: false}];
    wb.calcProperties.fullCalcOnLoad = true;
    return wb;
  }
  return {metadata, orderedDays, createWorkbook};
});
