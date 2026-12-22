/* Pure certificate reconciliation. No document text is executed as instructions. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ZimaCertificados = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const normalize = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  function station(value) {
    const key = normalize(value).replace(/^PEAJES?\s+(?:DE\s+)?/, '');
    return key === 'LA FRAGUA' ? 'FRAGUA' : key;
  }
  function date(value) {
    const raw = String(value || '').trim();
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : /^(\d{2})\/(\d{2})\/(\d{4})$/.test(raw) ? raw.slice(6) + '-' + raw.slice(3, 5) + '-' + raw.slice(0, 2) : '';
    if (!iso || Number.isNaN(Date.parse(iso + 'T00:00:00Z')) || new Date(iso + 'T00:00:00Z').toISOString().slice(0, 10) !== iso) throw Error('Fecha inválida en el documento.');
    return iso;
  }
  function amount(value) {
    const raw = String(value).trim();
    if (!/^\d+(?:\.\d{3})*(?:,00)?$/.test(raw)) throw Error('Importe ambiguo en el informe de transportadora.');
    const n = Number(raw.replace(/\./g, '').replace(/,00$/, ''));
    if (!Number.isSafeInteger(n) || n < 0) throw Error('Importe fuera de rango.');
    return n;
  }
  function linesFromItems(items) {
    const lines = [];
    for (const item of items.filter(i => i.str && i.str.trim())) {
      let line = lines.find(l => Math.abs(l.y - item.transform[5]) < 2);
      if (!line) { line = {y: item.transform[5], items: []}; lines.push(line); }
      line.items.push(item);
    }
    return lines.sort((a, b) => b.y - a.y).map(l => l.items.sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' ').replace(/\s+/g, ' ').trim());
  }
  function parseTransportPages(pages) {
    const result = {format: 'ENTRADAS_DIARIAS_CLIENTE', rows: [], notices: [], reportDate: '', operationDate: '', total: 0};
    let totals = 0, expectedTotal = 0;
    const ids = new Set();
    function sameDate(field, value) {
      const iso = date(value);
      if (result[field] && result[field] !== iso) throw Error('El PDF mezcla informes de fechas diferentes. Carga un informe por comparación.');
      result[field] = iso;
    }
    for (const raw of pages) {
      const lines = Array.isArray(raw) ? raw : linesFromItems(raw.items);
      const all = normalize(lines.join(' '));
      if (!all.includes('INFORME ENTRADAS DIARIAS POR CLIENTE') || !all.includes('BANCOLOMBIA') || !/AUTOPISTAS? DEL NORDESTE/.test(all)) throw Error('No se reconoce el informe de entradas diarias de Autopista del Nordeste.');
      let inEntries = false, pageRows = 0, closed = false;
      for (let i = 0; i < lines.length; i++) {
        const text = lines[i], key = normalize(text);
        const reportDate = key.match(/FECHA\s*:\s*(\d{2}\/\d{2}\/\d{4})/);
        if (reportDate) sameDate('reportDate', reportDate[1]);
        const operation = key.match(/(?:PLANILLAS DEL\s*:|^A\s*:)\s*(\d{2}\/\d{2}\/\d{4})/);
        if (operation) sameDate('operationDate', operation[1]);
        if (/ENTRADAS\s+PLANILLAS DEL/.test(key)) {inEntries = true; continue;}
        if (!inEntries && /^\d{5,20}\s+PEAJE/.test(key)) throw Error('Hay una entrada fuera de la tabla reconocida. No se puede validar el PDF.');
        if (inEntries && /^TOTALES\b/.test(key)) {
          const cells = text.trim().split(/\s+/);
          expectedTotal += amount(cells[cells.length - 1]); totals++; closed = true; inEntries = false;
          continue;
        }
        if (inEntries && /^\d/.test(key)) {
          const m = text.match(/^(\d{5,20})\s+(PEAJE(?:S)?\s+(?:DE\s+)?[A-ZÁÉÍÓÚÑ ]+?)\s+((?:\d[\d.,]*\s+){10}\d[\d.,]*)$/i);
          if (!m) throw Error('Hay una fila de entradas incompleta o con columnas diferentes. No se puede validar el PDF.');
          if (ids.has(m[1])) throw Error('Planilla de transportadora duplicada: ' + m[1]);
          ids.add(m[1]);
          const numbers = m[3].split(/\s+/).map(amount);
          result.rows.push({planilla: m[1], peaje: station(m[2]), total: numbers[10]}); pageRows++;
        }
        if (/NOVEDAD INFORMATIVA\s*:/.test(key)) {
          let notice = text;
          if (/^SUCURSAL\s*:/.test(normalize(lines[i + 1] || ''))) notice += ' ' + lines[i + 1];
          result.notices.push(notice);
        }
      }
      if (pageRows && !closed) throw Error('Falta el total de control de una página del informe.');
    }
    if (!result.rows.length || !totals || !result.reportDate || !result.operationDate) throw Error('NO VALIDADO: el PDF no contiene entradas legibles y sus fechas de control. No se admite un PDF escaneado.');
    result.total = result.rows.reduce((s, r) => s + r.total, 0);
    if (result.total !== expectedTotal) throw Error('Las entradas del PDF no suman su total de control. Revisa si faltan filas o páginas.');
    return result;
  }
  function compare(report, days, basis = 'total') {
    if (!days.length) throw Error('No hay filas del sistema para comparar.');
    const expected = new Map(), observed = new Map(), keys = new Set(), warnings = [], errors = [];
    for (const d of days) {
      const peaje = station(d.peaje), fecha = date(d.fechaRecaudo), id = peaje + '|' + fecha;
      if (!peaje || keys.has(id)) throw Error('Hay una fecha y peaje duplicados o incompletos en el certificado.');
      keys.add(id);
      if (![d.totalEntregado, d.totalIpRev].every(n => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)) throw Error('Corrige los importes del certificado antes de comparar.');
      expected.set(peaje, (expected.get(peaje) || 0) + d.totalEntregado + (basis === 'efectivo' ? 0 : d.totalIpRev));
      if (fecha > report.operationDate) errors.push('El recaudo de ' + fecha + ' es posterior a la operación del informe (' + report.operationDate + ').');
    }
    for (const row of report.rows) observed.set(station(row.peaje), (observed.get(station(row.peaje)) || 0) + row.total);
    const rows = [...new Set([...expected.keys(), ...observed.keys()])].sort().map(peaje => {
      const system = expected.get(peaje), transport = observed.get(peaje);
      if (system == null) errors.push('El informe incluye un peaje que no está seleccionado: ' + peaje + '.');
      if (transport == null) errors.push('El PDF no incluye el peaje seleccionado: ' + peaje + '.');
      const difference = system == null || transport == null ? null : transport - system;
      if (difference) errors.push('Diferencia de valores en ' + peaje + '.');
      return {peaje, system: system ?? null, transport: transport ?? null, difference};
    });
    if (report.reportDate < report.operationDate) errors.push('La fecha del informe es anterior a su operación.');
    warnings.push('El PDF consolida entradas por peaje. No acredita el desglose diario, FOSEVI separado, cuenta bancaria ni fecha efectiva de abono.');
    if (report.notices.length) warnings.push('El PDF registra ' + report.notices.length + ' novedades informativas. Deben revisarse aunque los totales coincidan.');
    return {status: errors.length ? 'CON DIFERENCIAS' : report.notices.length ? 'TOTALES COINCIDEN · CON NOVEDADES' : 'TOTALES COINCIDEN', rows, errors, warnings};
  }
  return {station, date, amount, linesFromItems, parseTransportPages, compare};
});
