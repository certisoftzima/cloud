/* Shared certificate export and reconciliation UI. */
(() => {
  'use strict';
  let comparisonRevision = 0;
  normalizarPeajeLocal=value=>String(value||'').split(' + ').filter(Boolean).map(ZimaCertificados.station).sort().join(' + ');
  window.nombrePeajeLocal = value => String(value || '').split(' + ').map(p => /^peajes?\s+zaragoza$/i.test(p.trim()) ? 'Zaragoza' : p.trim()).join(' + ');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
  async function leerPdf(file) {
    const doc = await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
    if (doc.numPages > 30) {await doc.destroy();throw Error('El PDF admite máximo 30 páginas.');}
    const pages=[];
    try {
      for(let pageNumber=1;pageNumber<=doc.numPages;pageNumber++) {
        const page=await doc.getPage(pageNumber);
        pages.push(await page.getTextContent());
      }
    } finally {await doc.destroy();}
    return ZimaCertificados.parseTransportPages(pages);
  }
  const baseCargar = cargar;
  const stationLabel=value=>({FRAGUA:'Fragua',ZARAGOZA:'Zaragoza','SANTA ISABEL':'Santa Isabel'}[ZimaCertificados.station(value)]||value);
  function syncStationChoices() {
    const select=$('peaje'),group=$('certPeajes');
    if(!group)return;
    const selected=new Set(select.value.split(' + ').filter(Boolean).map(ZimaCertificados.station));
    group.querySelectorAll('input').forEach(input=>{input.checked=selected.has(ZimaCertificados.station(input.value));});
    $('certPeajesResumen').textContent=selected.size?'Seleccionados: '+select.value.split(' + ').map(stationLabel).join(' y '):'Selecciona uno o los dos peajes.';
  }
  function renderStationChoices() {
    const select=$('peaje'),group=$('certPeajes');if(!group)return;
    const options=[...select.options].filter(o=>o.value&&!o.value.includes(' + ')&&['FRAGUA','ZARAGOZA','SANTA ISABEL'].includes(ZimaCertificados.station(o.value)));
    const unique=new Map();options.forEach(o=>{const key=ZimaCertificados.station(o.value);if(!unique.has(key))unique.set(key,o);});
    group.replaceChildren();
    const legend=document.createElement('legend');legend.textContent='Peajes a certificar';group.append(legend);
    for(const option of unique.values()) {
      const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
      input.type='checkbox';input.value=option.value;input.name='certPeajes';text.textContent=stationLabel(option.value);
      label.append(input,text);group.append(label);
      input.addEventListener('change',()=>{
        const chosen=[...group.querySelectorAll('input:checked')];
        if(chosen.length>2){input.checked=false;aviso('Selecciona como máximo dos peajes.',true);return;}
        const value=chosen.map(i=>i.value).sort().join(' + ');
        if(value&&![...select.options].some(o=>o.value===value))select.add(new Option(chosen.map(i=>stationLabel(i.value)).join(' + '),value));
        select.value=value;syncStationChoices();select.dispatchEvent(new Event('change',{bubbles:true}));
      });
    }
    if(!options.length){const message=document.createElement('span');message.textContent='No se pudo cargar la lista de peajes. Pulsa Actualizar.';group.append(message);}
    syncStationChoices();
  }
  let summaryRevision=0;
  cargarResumenSistema=async function() {
    syncStationChoices();
    const revision=++summaryRevision;
    comparisonRevision++;
    if($('compararResultado')){$('compararResultado').textContent='';$('compararArchivo').value='';}
    resumenSistema=null;certificadoActual=null;$('printBtn').disabled=true;
    const fechaDesde=$('fechaDesde').value,fechaHasta=$('fechaHasta').value,peaje=$('peaje').value;
    pintarDetalleIpRev();actualizarResumen();
    if(!fechaDesde||!fechaHasta||!peaje)return;
    const days=(Date.parse(fechaHasta+'T00:00:00Z')-Date.parse(fechaDesde+'T00:00:00Z'))/86400000;
    if(!Number.isFinite(days)||days<0||days>2){aviso('Selecciona entre uno y tres días consecutivos.',true);return;}
    const response=await apiGet('resumencertificacionrecaudo',{fechaDesde,fechaHasta,peaje});
    if(revision!==summaryRevision)return;
    if(!response.ok)throw Error(response.error||'No se pudo consultar el resumen.');
    const fila=(response.rows||[]).find(r=>normalizarPeajeLocal(r.peaje)===normalizarPeajeLocal(peaje));
    resumenSistema={fila};pintarDetalleIpRev();actualizarResumen();
  };
  cargar = async function () {
    const anterior=$('peaje').value;
    await baseCargar();
    const select = $('peaje');
    const options = [...select.options].filter(o => o.value && !o.value.includes(' + '));
    const selectedKeys=anterior.split(' + ').filter(Boolean).map(ZimaCertificados.station);
    const selectedOptions=selectedKeys.map(p=>options.find(o=>ZimaCertificados.station(o.value)===p));
    if (selectedOptions.length>1&&selectedOptions.every(Boolean)) {
      const value=selectedOptions.map(o=>o.value).sort().join(' + ');
      select.add(new Option(selectedOptions.map(o=>stationLabel(o.value)).join(' + '),value));
      select.value=value;await cargarResumenSistema();
    }
    renderStationChoices();
  };
  const baseEditar = editarGuardado;
  editarGuardado = async function (id) {
    const c = certificados.find(c => String(c.id) === String(id));
    if (c?.peaje.includes(' + ') && ![...$('peaje').options].some(o => o.value === c.peaje)) $('peaje').add(new Option(c.peaje.split(' + ').map(stationLabel).join(' + '), c.peaje));
    await baseEditar(id);
    syncStationChoices();
  };
  leerCorreccionesDetalle = function () {
    return (resumenSistema?.fila?.detalleDiario || []).map((d, i) => ({
      fechaRecaudo: d.fechaRecaudo, peaje: d.peaje,
      totalEntregado: readAmount(i, 'entregado', d.totalEntregado),
      totalIpRev: readAmount(i, 'iprev', d.totalIpRev)
    }));
  };
  function readAmount(i, field, fallback) {
    const raw = document.querySelector(`[data-cert-row="${i}"][data-campo="${field}"]`)?.value;
    return raw === '' ? NaN : Number(raw ?? fallback);
  }
  pintarDetalleIpRev = function () {
    const rows = resumenSistema?.fila?.detalleDiario || [];
    const count=rows.reduce((n,d)=>n+(d.planillas||[]).length,0);
    $('iprevDetalleResumen').textContent = `${count} planillas encontradas · ${rows.length} días por peaje · rango completo`;
    $('iprevDetalle').innerHTML = rows.length ? rows.map((d, i) => `<tr><td>${esc(d.fechaRecaudo)}<br><strong>${esc(d.peaje)}</strong></td><td>${esc((d.planillas || []).map(p => p.codigo || p.id).join(', '))}</td><td>${esc(d.cuentaAhorro)}</td><td>${esc(d.fechaAbono)}</td><td><input aria-label="Entregado ${esc(d.peaje)} ${esc(d.fechaRecaudo)}" type="number" min="0" step="1" data-dia-recaudo="${i}" data-cert-row="${i}" data-campo="entregado" value="${num(d.totalEntregado)}"></td><td><input aria-label="IPREV ${esc(d.peaje)} ${esc(d.fechaRecaudo)}" type="number" min="0" step="1" data-dia-recaudo="${i}" data-cert-row="${i}" data-campo="iprev" value="${num(d.totalIpRev)}"></td><td class="money">${money(num(d.totalEntregado) + num(d.totalIpRev))}</td><td>${esc(d.estadoIpRev || 'APROBADO')}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">Selecciona fechas y peajes con registros.</td></tr>';
    $('iprevDetalle').querySelectorAll('input').forEach(input => input.addEventListener('input', () => {
      const cambios = leerCorreccionesDetalle(), fila = resumenSistema.fila;
      fila.totalEntregado = cambios.reduce((s, d) => s + d.totalEntregado, 0);
      fila.totalIpRev = cambios.reduce((s, d) => s + d.totalIpRev, 0);
      fila.valorTotal = fila.totalRecaudo = fila.totalEntregado + fila.totalIpRev;
      cambios.forEach((d, i) => { $('iprevDetalle').rows[i].cells[6].textContent = money(d.totalEntregado + d.totalIpRev); });
      actualizarResumen();
    }));
    rows.forEach((dia,i)=>{
      const cell=$('iprevDetalle').rows[i]?.cells[1];if(!cell)return;
      cell.classList.add('cert-planillas-list');
      cell.replaceChildren();
      for(const p of dia.planillas||[]){
        const line=document.createElement('div');
        line.textContent=[p.codigo||p.id||'Sin código',p.tipoPlanilla||'RECAUDO',p.estado||'Sin estado',money(p.total),p.motivoNoSuma||''].filter(Boolean).join(' · ');
        cell.append(line);
      }
      if(!(dia.planillas||[]).length)cell.textContent='No hay planillas creadas para este peaje y día.';
    });
  };
  async function excel(c) {
    try {
      if (!window.ExcelJS) throw Error('No se pudo cargar el generador de Excel.');
      const template = await fetch('assets/templates/certificacion-recaudo.xlsx');
      if (!template.ok) throw Error('No se pudo cargar la plantilla del certificado.');
      const wb = await ZimaPlantillaCertificado.createWorkbook(ExcelJS, await template.arrayBuffer(), c);
      const url=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const a=document.createElement('a'); a.href=url; a.download=`Certificado-${c.id}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch(e) {aviso(e.message,true);}
  }
  const baseHistorial=pintarHistorial;
  htmlCertificado = function(c) {
    const days=ZimaPlantillaCertificado.orderedDays(c),meta=ZimaPlantillaCertificado.metadata({...c,detalle:days});
    const total = field => days.reduce((s,d)=>s+d[field],0);
    const printDate=value=>{const f=ZimaCertificados.date(value);return f.slice(8)+'-'+['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][Number(f.slice(5,7))-1]+'-'+f.slice(2,4);};
    const rows=days.map(d=>`<tr><td>${esc(printDate(d.fechaRecaudo))}</td><td>PEAJE ${esc(d.peaje)}</td><td>${esc(d.cuentaAhorro)}</td><td>${esc(printDate(d.fechaAbono))}</td><td>${money(d.totalEntregado+d.totalIpRev)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado)}</td></tr>`);
    while(rows.length<6)rows.push('<tr>'+ '<td>&nbsp;</td>'.repeat(7)+'</tr>');
    return `<div class="cert-template"><table><colgroup>${[21.3,15,11.4,12.5,12.6,12.5,14.7].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><tbody><tr class="template-head"><td><img src="assets/templates/logo-certificado.png" alt="ZIMA Seguridad"></td><td colspan="5">FORMATO CERTIFICACIÓN POR SERVICIOS DE CONSOLIDACION DE VALORES<br>RECAUDO EMPRESARIAL</td><td>ZI-F-RDO-50<br>Versión: 01<br>Fecha: 2023/01/16</td></tr><tr><td colspan="2">NOMBRE DE LA CONCESIÓN</td><td colspan="5" class="template-gray">${esc(meta.concesion)}</td></tr><tr><td colspan="2">NIT DE LA CONCESIÓN</td><td colspan="5" class="template-gray">${esc(meta.nit)}</td></tr><tr><td colspan="7" class="template-company">ZIMA SEGURIDAD LTDA<br>NIT. 900464667-8<br>Manga, tercer callejón de Manga, Cra 19 # 26 - 34<br>Tel.317 4516754<br>www.zimaseguridad.com.co</td></tr><tr><td colspan="7" class="template-summary">RESUMEN DE RECAUDOS&nbsp; ${esc(c.id)}</td></tr><tr class="template-bank"><td></td><td colspan="4">FIDUCIARIA BANCOLOMBIA S.A</td><td colspan="2"></td></tr><tr class="template-labels">${['F. DE RECAUDO','E.D.R','CTA AHORRO','F. DE ABONO','RECAUDO TOTAL','IP/REV','EFECTIVO'].map(h=>`<td>${h}</td>`).join('')}</tr><tr><td colspan="7" style="height:15pt"></td></tr>${rows.join('')}<tr class="template-total"><td colspan="4">TOTAL</td><td>${money(total('totalEntregado')+total('totalIpRev'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado'))}</td></tr><tr><td colspan="7" class="template-note">Nota:<br><br>*Si en el termino de 72 horas no recibimos observaciones sobre los valores, se aceptan estos como definitivos.</td></tr></tbody></table><div class="template-sign">Atentamente.<br><br>Jose M. Simancas T.<br>Jefe de Recaudo.<br>Zima Seguridad Ltda.</div></div>`;
  };
  const basePdf=descargarPDF;
  descargarPDF=function(c){try{basePdf(c);}catch(e){aviso(e.message,true);}};
  pintarHistorial=function(){baseHistorial();document.querySelectorAll('[data-print-id]').forEach(btn=>{const b=document.createElement('button');b.type='button';b.className='small-btn';b.textContent='Excel';b.onclick=()=>excel(certificados.find(c=>String(c.id)===btn.dataset.printId));btn.after(b);});};
  document.addEventListener('DOMContentLoaded',()=>{
    if (!autorizado() || !SESSION.token) return;
    const select=$('peaje'),previousLabel=select.closest('label'),choices=document.createElement('div');
    choices.className='cert-station-picker';choices.innerHTML='<fieldset id="certPeajes" class="cert-station-options"><legend>Peajes a certificar</legend><span>Cargando peajes…</span></fieldset><small id="certPeajesResumen" role="status" aria-live="polite">Selecciona uno o los dos peajes.</small>';
    previousLabel.hidden=true;previousLabel.after(choices);
    const b=document.createElement('button');b.className='btn';b.type='button';b.textContent='Descargar Excel';b.onclick=()=>certificadoActual ? excel(certificadoActual) : aviso('Primero emite un certificado.',true);$('printBtn').after(b);
    const panel=document.createElement('section');panel.className='panel';panel.innerHTML='<div class="panel-head"><strong>Comparar informe de transportadora</strong></div><div class="panel-body"><label>Informe PDF de entradas diarias (máximo 5 MB) <input id="compararArchivo" type="file" accept=".pdf,application/pdf"></label><p class="help">Compara el total de entradas por peaje con la suma de recaudo y FOSEVI de los días seleccionados. El PDF se procesa en este equipo. Sus novedades se muestran para revisión. La cuenta, el abono y el detalle de cada día no se acreditan con este informe.</p><div id="compararResultado" role="status" aria-live="polite" style="margin-top:12px"></div></div>';
    $('iprevDetalle').closest('section').after(panel);
    function invalidateComparison() {comparisonRevision++;$('compararArchivo').value='';$('compararResultado').textContent='La consulta o los valores cambiaron. Selecciona el PDF para comparar.';}
    ['fechaDesde','fechaHasta','peaje','refreshBtn'].forEach(id=>$(id).addEventListener(id==='refreshBtn'?'click':'change',invalidateComparison));
    $('iprevDetalle').addEventListener('input',invalidateComparison);
    $('compararArchivo').addEventListener('change',async e=>{
      const output=$('compararResultado'), revision=++comparisonRevision;output.textContent='Leyendo y comparando PDF…';
      try{
        const file=e.target.files[0];if(!file)return;if(file.size>5*1024*1024)throw Error('El archivo supera 5 MB.');
        if(!resumenSistema?.fila)throw Error('Consulta primero las fechas y peajes.');
        const consulta=JSON.stringify([$('fechaDesde').value,$('fechaHasta').value,$('peaje').value,leerCorreccionesDetalle()]);
        const report=await leerPdf(file);
        if(revision!==comparisonRevision)return;
        if(consulta!==JSON.stringify([$('fechaDesde').value,$('fechaHasta').value,$('peaje').value,leerCorreccionesDetalle()]))throw Error('La consulta cambió durante la lectura. Selecciona de nuevo el PDF.');
        const result=ZimaCertificados.compare(report,leerCorreccionesDetalle());
        output.innerHTML=`<strong class="${result.errors.length?'diff-warn':'diff-ok'}">${esc(result.status)}</strong><p>Informe: ${esc(report.reportDate)} · Operación de transportadora: ${esc(report.operationDate)} · Total PDF: ${money(report.total)}</p><div class="table-wrap"><table style="min-width:570px"><thead><tr><th>Peaje</th><th>Recaudo + FOSEVI del sistema</th><th>Transportadora</th><th>Diferencia (PDF − sistema)</th></tr></thead><tbody>${result.rows.map(r=>`<tr><td>${esc(r.peaje)}</td><td class="money">${r.system==null?'No seleccionado':money(r.system)}</td><td class="money">${r.transport==null?'Sin entrada':money(r.transport)}</td><td class="money ${r.difference?'diff-warn':''}">${r.difference==null?'No comparable':money(r.difference)}</td></tr>`).join('')}</tbody></table></div>${result.errors.map(e=>`<p class="diff-warn">${esc(e)}</p>`).join('')}${result.warnings.map(w=>`<p>${esc(w)}</p>`).join('')}${report.notices.length?`<details open><summary>Novedades del PDF (${report.notices.length})</summary><ul>${report.notices.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details>`:''}`;
      }catch(err){if(revision===comparisonRevision)output.textContent='NO VALIDADO: '+err.message;}
    });
  });
})();
