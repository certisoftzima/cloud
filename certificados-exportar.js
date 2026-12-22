(() => {
  async function excel(c) {
    try {
      if (!window.ExcelJS) throw Error('No se pudo cargar el generador de Excel.');
      const template = await fetch('assets/templates/certificacion-recaudo.xlsx');
      if (!template.ok) throw Error('No se pudo cargar la plantilla del certificado.');
      const wb = await ZimaPlantillaCertificado.createWorkbook(ExcelJS, await template.arrayBuffer(), c);
      const url=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const a=document.createElement('a'); a.href=url; a.download=`Certificado-${c.id}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      return true;
    } catch(e) {aviso(e.message,true);return false;}
  }
  window.ZimaDescargarExcel=excel;
  const baseHistorial=pintarHistorial;
  htmlCertificado = function(c) {
    const days=ZimaPlantillaCertificado.orderedDays(c),meta=ZimaPlantillaCertificado.metadata({...c,detalle:days});
    const total = field => days.reduce((s,d)=>s+d[field],0);
    const printDate=value=>{const f=ZimaCertificados.date(value);return f.slice(8)+'-'+['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][Number(f.slice(5,7))-1]+'-'+f.slice(2,4);};
    const rows=days.map(d=>`<tr class="template-data"><td>${esc(printDate(d.fechaRecaudo))}</td><td>PEAJE ${esc(d.peaje)}</td><td>${esc(d.cuentaAhorro)}</td><td>${esc(printDate(d.fechaAbono))}</td><td>${money(d.totalEntregado)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado+d.totalIpRev)}</td></tr>`);
    while(rows.length<6)rows.push('<tr>'+ '<td>&nbsp;</td>'.repeat(7)+'</tr>');
    return `<div class="cert-template"><table><colgroup>${[21.3,15,11.4,12.5,12.6,12.5,14.7].map(w=>`<col style="width:${w}%">`).join('')}</colgroup><tbody><tr class="template-head"><td><img src="assets/templates/logo-certificado.png" alt="ZIMA Seguridad"></td><td colspan="5">FORMATO CERTIFICACIÓN POR SERVICIOS DE CONSOLIDACION DE VALORES<br>RECAUDO EMPRESARIAL</td><td>ZI-F-RDO-50<br>Versión: 01<br>Fecha: 2023/01/16</td></tr><tr><td colspan="2">NOMBRE DE LA CONCESIÓN</td><td colspan="5" class="template-gray">${esc(meta.concesion)}</td></tr><tr><td colspan="2">NIT DE LA CONCESIÓN</td><td colspan="5" class="template-gray">${esc(meta.nit)}</td></tr><tr><td colspan="7" class="template-company">ZIMA SEGURIDAD LTDA<br>NIT. 900464667-8<br>Manga, tercer callejón de Manga, Cra 19 # 26 - 34<br>Tel.317 4516754<br>www.zimaseguridad.com.co</td></tr><tr><td colspan="7" class="template-summary">RESUMEN DE RECAUDOS&nbsp; ${esc(c.id)}</td></tr><tr class="template-bank"><td></td><td colspan="4">FIDUCIARIA BANCOLOMBIA S.A</td><td colspan="2"></td></tr><tr class="template-labels">${['F. DE RECAUDO','E.D.R','CTA AHORRO','F. DE ABONO','RECAUDO','FOSEVI','VALOR TOTAL'].map(h=>`<td>${h}</td>`).join('')}</tr><tr><td colspan="7" style="height:15pt"></td></tr>${rows.join('')}<tr class="template-total"><td colspan="4">TOTAL</td><td>${money(total('totalEntregado'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado')+total('totalIpRev'))}</td></tr><tr><td colspan="7" class="template-note">Nota:<br><br>*Si en el termino de 72 horas no recibimos observaciones sobre los valores, se aceptan estos como definitivos.</td></tr></tbody></table><div class="template-sign">Atentamente.<br><br><strong>José M. Simancas T.</strong><br>Responsable de Certificación · Jefe de Recaudo<br>Zima Seguridad Ltda.</div></div>`;
  };
  pintarHistorial=function(){baseHistorial();document.querySelectorAll('[data-print-id]').forEach(btn=>{const b=document.createElement('button');b.type='button';b.className='small-btn';b.textContent='Descargar';b.dataset.downloadId=btn.dataset.printId;b.disabled=Boolean(certificados.find(c=>String(c.id)===btn.dataset.printId)?.estado==='ANULADO');b.onclick=()=>excel(certificados.find(c=>String(c.id)===btn.dataset.printId));btn.after(b);});};

 document.addEventListener('DOMContentLoaded',()=>{if(!SESSION.token||!autorizado())return;if($('excelBtn'))$('excelBtn').addEventListener('click',()=>certificadoActual?excel(certificadoActual):aviso('Primero genera un certificado.',true));if($('printBtn'))$('printBtn').addEventListener('click',imprimirActual);});
})();
