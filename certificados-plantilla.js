/* Fill the supplied ZI-F-RDO-50 template, preserving its layout. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./certificados-core.js'), root);
  else root.ZimaPlantillaCertificado = factory(root.ZimaCertificados, root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core, root) {
  'use strict';
  function metadata(c) {
    const stations = [...new Set((c.detalle || []).map(d => core.station(d.peaje || c.peaje)))];
    const configs=(c.detalle||[]).map(d=>{let concesion=String(d.concesion||'').trim(),nit=String(d.nitConcesion||'').trim();if(!concesion||!nit){const key=core.station(d.peaje||c.peaje),cfg=(root.ZimaPeajesCatalogo||[]).find(p=>core.station(p.nombre)===key);if(cfg){concesion=cfg.concesion;nit=cfg.nit}else if(['FRAGUA','ZARAGOZA'].includes(key)){concesion='AUTOPISTA DEL NORDESTE S.A.S.';nit='900793991-0'}}return {concesion,nit}});
    const concessions=[...new Set(configs.map(d=>d.concesion).filter(Boolean))],nits=[...new Set(configs.map(d=>d.nit).filter(Boolean))];
    if (!stations.length || configs.some(d=>!d.concesion||!d.nit)) throw Error('Falta configurar la concesión y el NIT para uno o más peajes. Revisa la configuración del gran administrador.');
    return {concesion: concessions.join(' / '), nit: nits.join(' / ')};
  }
  function orderedDays(c) {
    if (!c?.id || c.estado !== 'APROBADO') throw Error('Primero emite y aprueba el certificado.');
    if (!Array.isArray(c.detalle) || !c.detalle.length) throw Error('El certificado necesita al menos una fila de recaudo.');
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
    // The source workbook carries 178 cutout images from its old report.
    // Keep only the ZIMA logo anchored at B2; these fragments cause the
    // certificate page to print as a pile of clipped pictures.
    ws._media = ws._media.filter(image => {
      const topLeft = image.range && image.range.tl;
      return image.type !== 'image' || (topLeft && Math.floor(topLeft.col) === 1 && Math.floor(topLeft.row) === 1);
    });
    const extraRows=Math.max(0,days.length-6);
    if(extraRows){
      ws.spliceRows(16,0,...Array.from({length:extraRows},()=>[]));
      const source=ws.getRow(15);
      for(let r=16;r<16+extraRows;r++){
        const target=ws.getRow(r);target.height=source.height;
        for(let col=2;col<=8;col++)target.getCell(col).style={...source.getCell(col).style};
      }
    }
    ws.getCell('D3').value = meta.concesion;
    ws.getCell('D4').value = meta.nit;
    ws.getCell('B6').value = 'RESUMEN DE RECAUDOS  ' + c.id;
    ws.getCell('G7').value = null; // Old template contains an empty merged range.
    // Conservar la firma inferior original sin agregar un bloque duplicado.
    const noteRow=19+extraRows,totalRow=16+extraRows,lastDataRow=9+days.length;
    ws.getCell('B'+noteRow).value = ' *Si en el termino de 72 horas no recibimos observaciones sobre los valores, se aceptan estos como definitivos.';
    for(let r=20+extraRows;r<=22+extraRows;r++)ws.getCell('B'+r).value=null;
    // Remove the source's manual reconciliation cells outside the print area.
    for (let r = 1; r <= 45; r++) for (let col = 9; col <= 11; col++) ws.getCell(r, col).value = null;
    for (let r = 10; r <= Math.max(15,lastDataRow); r++) for (let col = 2; col <= 8; col++) ws.getCell(r, col).value = null;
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
      ws.getCell(col + totalRow).value = {formula: `SUM(${col}10:${col}${lastDataRow})`, result: total};
    });
    // Corporate palette shared with the printable certificate.
    const navy='FF173D56',ink='FF18354D',line='FFD3DEE6';
    for(let r=2;r<=27+extraRows;r++)for(let col=2;col<=8;col++){
      const cell=ws.getCell(r,col);if(cell.isMerged&&cell.master.address!==cell.address)continue;
      cell.font={...cell.font,name:'Arial',color:{argb:ink}};
      if(r>=10&&r<totalRow){
        cell.font={...cell.font,size:10,bold:col>=6};
        cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:r%2?'FFFFFFFF':'FFF3F7FA'}};
        cell.alignment={...cell.alignment,vertical:'middle',horizontal:col>=6?'right':'center'};
        cell.border={bottom:{style:'hair',color:{argb:line}}};
      }
    }
    for(const r of [6,8,totalRow])for(let col=2;col<=8;col++){
      const cell=ws.getCell(r,col);if(cell.isMerged&&cell.master.address!==cell.address)continue;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:r===8?'FFEAF1F6':navy}};
      cell.font={...cell.font,name:'Arial',bold:true,color:{argb:r===8?ink:'FFFFFFFF'}};
      cell.alignment={...cell.alignment,vertical:'middle',wrapText:true};
    }
    for(const r of [3,4]){const cell=ws.getCell('D'+r);cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF0F5F8'}};cell.font={...cell.font,bold:true,color:{argb:ink}};}
    ws.getCell('C2').font={...ws.getCell('C2').font,bold:true,color:{argb:navy}};
    for(let r=10;r<totalRow;r++)ws.getRow(r).height=23;
    ws.getRow(8).height=30;ws.getRow(totalRow).height=28;
    ws.getCell('B'+noteRow).font={name:'Arial',size:9,color:{argb:'FF50677A'}};
    ws.getCell('B'+noteRow).alignment={wrapText:true,vertical:'middle',horizontal:'left'};
    // Template dimensions and printing match the supplied portrait form.
    ws.pageSetup = {...ws.pageSetup, orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printArea: `B2:H${27+extraRows}`};
    ws.views = [{showGridLines: false}];
    wb.calcProperties.fullCalcOnLoad = true;
    return wb;
  }
  return {metadata, orderedDays, createWorkbook};
});
