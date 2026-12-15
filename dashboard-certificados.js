(async () => {
  if (!await ZimaAccess.ready) return;
  'use strict';
  const $ = id => document.getElementById(id);
  const api = 'https://script.google.com/macros/s/AKfycbz0aNQCNXh8SwhHlpfQvJPi1jts5gfbt20uVvIzsMstR-zxOqJsvxbJHd1EUFMy4aSKdQ/exec';
  const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const now = new Date();
  const money = n => new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = c => String(c.fechaHasta || c.fechaRecaudo || c.fechaDesde || '');
  const session = window.ZimaUI.getSupportSession();
  let rows = [];
  let loaded = false;
  let loading = false;
  function percentage(value) { return value === null ? 'Sin comparacion disponible' : `${value > 0 ? '+' : ''}${value.toLocaleString('es-CO',{maximumFractionDigits:1})} %`; }
  function delta(value) { return `${value > 0 ? '+' : value < 0 ? '-' : ''}${money(Math.abs(value))}`; }
  function jsonp(payload) {
    return new Promise((resolve,reject) => {
      const callback = '__certDashboard_' + Date.now();
      const script = document.createElement('script');
      const cleanup = () => { clearTimeout(timer); delete window[callback]; script.remove(); };
      const timer = setTimeout(() => { cleanup(); reject(new Error('La consulta tardó demasiado. Vuelve a actualizar.')); },20000);
      window[callback] = data => { cleanup(); resolve(data); };
      script.onerror = () => { cleanup(); reject(new Error('No fue posible consultar los certificados.')); };
      script.src = api + '?' + new URLSearchParams({...payload,callback});
      document.head.appendChild(script);
    });
  }
  async function request() {
    const payload = {action:'certificadosrecaudo',soloCertificados:'true',usuario:session.usuario,rol:session.rol,peaje:session.peaje,token:session.token,sessionToken:session.token};
    if (window.google?.script?.run) return new Promise((resolve,reject) => google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).apiGet(payload));
    return jsonp(payload);
  }
  function totals(year) { return DashboardCertificados.resumen(rows,year,$('peaje').value); }
  function render() {
    if (!loaded) return;
    const year = Number($('year').value), month = Number($('month').value);
    const result = totals(year);
    const previous = month ? result.meses[month-1] : totals(year-1).meses[11];
    const selected = result.meses[month];
    const change = DashboardCertificados.variacion(selected.total,previous.total);
    $('total').textContent = money(result.total);
    $('monthLabel').textContent = 'Certificado en ' + months[month].toLowerCase();
    $('monthTotal').textContent = money(selected.total);
    $('monthCount').textContent = selected.cantidad + ' certificados aprobados';
    $('change').textContent = percentage(change.porcentaje);
    $('change').className = change.diferencia > 0 ? 'up' : change.diferencia < 0 ? 'down' : '';
    $('difference').textContent = delta(change.diferencia) + ' frente a ' + months[(month+11)%12].toLowerCase();
    $('count').textContent = result.certificados.length;
    $('average').textContent = 'Promedio por certificado: ' + money(result.certificados.length ? result.total/result.certificados.length : 0);
    $('monthly').innerHTML = result.meses.map((m,i) => {
      if (!m.cantidad && !m.total) return '';
      const p = i ? result.meses[i-1] : totals(year-1).meses[11];
      const d = DashboardCertificados.variacion(m.total,p.total);
      return `<tr class="monthly-data-row${i===month?' is-selected':''}" data-month="${i}" tabindex="0" role="button" aria-label="Ver certificados de ${months[i]}"><td>${months[i]}</td><td>${m.cantidad}</td><td>${money(m.total)}</td><td class="${d.diferencia<0?'down':d.diferencia>0?'up':''}">${delta(d.diferencia)}</td><td>${percentage(d.porcentaje)}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="empty">No hay actividad mensual para este año y peaje.</td></tr>';
    $('monthly').querySelectorAll('.monthly-data-row').forEach(row => {
      const selectMonth = () => { $('month').value = row.dataset.month; render(); };
      row.addEventListener('click', selectMonth);
      row.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectMonth(); } });
    });
    const recent = result.certificados.filter(c => Number(date(c).slice(5,7))-1 === month).sort((a,b) => date(b).localeCompare(date(a)));
    $('recent').innerHTML = recent.length ? recent.map(c => `<tr><td>${esc(c.id)}</td><td>${esc(c.peaje)}</td><td>${esc(c.fechaDesde || c.fechaRecaudo)} a ${esc(c.fechaHasta || c.fechaRecaudo)}</td><td>${money(Number(c.totalRecaudoTransbank))}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No hay certificados aprobados para este mes y peaje.</td></tr>';
    draw(result,year,month);
  }
  function draw(result,year,month) {
    if (!result.certificados.length) { $('chart').innerHTML = '<div class="empty">Todavía no hay certificados aprobados para estos filtros.</div>'; return; }
    const maximum = Math.max(...result.meses.map(m=>m.total),1);
    const y = value => 248-value/maximum*190;
    const compact = value => new Intl.NumberFormat('es-CO',{notation:'compact',maximumFractionDigits:1}).format(value);
    const points=result.meses.map((m,i)=>({x:124+i*73,y:y(m.total)}));
    const linePath=points.map((p,i)=>(i?'L':'M')+' '+p.x+' '+p.y).join(' ');
    const areaPath=`${linePath} L ${points[points.length-1].x} 248 L ${points[0].x} 248 Z`;
    const grid=Array.from({length:5},(_,i)=>`<line class="chart-gridline ${i===4?'chart-baseline':''}" x1="90" x2="990" y1="${58+i*47.5}" y2="${58+i*47.5}"/><text class="chart-axis-label" x="78" y="${62+i*47.5}" text-anchor="end">$ ${compact(maximum*(1-i/4))}</text>`).join('');
    const selected=points[month];
    const selectedMonth=result.meses[month];
    const markers=result.meses.map((m,i)=>`<g class="market-point ${i===month?'is-selected':''}" tabindex="0" aria-label="${esc(months[i])}: ${esc(money(m.total))}; ${m.cantidad} certificados"><title>${months[i]}: ${money(m.total)} · ${m.cantidad} certificados aprobados</title><circle class="market-point-hit" cx="${points[i].x}" cy="${points[i].y}" r="12"/><circle class="market-point-core" cx="${points[i].x}" cy="${points[i].y}" r="${i===month?6:4}"/></g>`).join('');
    $('chart').innerHTML=`<div class="chart-legend"><span><i class="legend-dot selected" aria-hidden="true"></i>${months[month]} seleccionado</span><span><i class="legend-line" aria-hidden="true"></i>Montos certificados</span><span class="chart-unit">COP · valores exactos en la tabla inferior</span></div><svg class="chart market-chart" viewBox="0 0 1020 300" role="img" aria-labelledby="chartTitle chartDescription"><title id="chartTitle">Evolución mensual de montos certificados en ${year}</title><desc id="chartDescription">Gráfica de línea de los montos certificados para cada mes. El mes seleccionado está marcado y los valores exactos también están disponibles en la tabla de comparación mensual.</desc><defs><linearGradient id="marketArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3a93ca" stop-opacity=".24"/><stop offset="100%" stop-color="#3a93ca" stop-opacity=".015"/></linearGradient><linearGradient id="marketStroke" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#54b5cc"/><stop offset="100%" stop-color="#2873ba"/></linearGradient></defs>${grid}<line class="market-crosshair" x1="${selected.x}" x2="${selected.x}" y1="58" y2="248"/><path class="market-area" d="${areaPath}"/><path class="market-line" d="${linePath}"/><circle class="market-selected-halo" cx="${selected.x}" cy="${selected.y}" r="11"/><g class="market-points">${markers}</g><text class="chart-selected-value" x="${selected.x}" y="${Math.max(43,selected.y-18)}" text-anchor="middle">$ ${compact(selectedMonth.total)}</text>${months.map((m,i)=>`<text class="chart-month-label" x="${points[i].x}" y="278" text-anchor="middle">${m.slice(0,3)}</text>`).join('')}</svg>`;
  }
  async function load() {
    if (loading) return;
    loading = true;
    $('notice').textContent = '';
    $('sync').textContent = 'Consultando certificados…';
    try {
      const response = await request();
      if (!response.ok) throw new Error(response.error || 'No se pudieron cargar los certificados.');
      if (!Array.isArray(response.rows)) throw new Error('La respuesta no contiene un listado válido de certificados.');
      rows = response.rows;
      loaded = true;
      const yearValue = $('year').value, peajeValue = $('peaje').value;
      const years = [...new Set([now.getFullYear(),...rows.map(c=>Number(date(c).slice(0,4))).filter(y=>y>1900&&y<3000)])].sort((a,b)=>b-a);
      $('year').innerHTML = years.map(y=>`<option>${y}</option>`).join('');
      $('year').value = years.includes(Number(yearValue)) ? yearValue : now.getFullYear();
      $('peaje').innerHTML = '<option value="">Todos los peajes</option>' + [...new Set(rows.map(c=>c.peaje).filter(Boolean))].sort().map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');
      if ([...$('peaje').options].some(o=>o.value===peajeValue)) $('peaje').value = peajeValue;
      render();
      $('sync').textContent = 'Actualizado: ' + new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'});
    } catch(error) {
      $('notice').textContent = (error.message || 'No fue posible actualizar.') + (loaded ? ' Se conservan los últimos datos cargados.' : '');
      $('sync').textContent = loaded ? 'Datos sin actualizar' : 'Sin datos disponibles';
      if(!loaded)$('chart').innerHTML='<div class="cert-load-state cert-load-error">No se pudo cargar el panel. Comprueba la conexión y vuelve a actualizar.</div>';
    } finally { loading=false; }
  }
  if (!session.token) { location.replace('login.html'); return; }
  $('userName').textContent = session.nombre || session.usuario || 'Usuario';
  ZimaUI.renderAvatar($('avatar'),session.foto,$('userName').textContent.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
  $('userRole').textContent = String(session.rol).toUpperCase() === 'JEFE' ? 'Jefe de Recaudo' : 'Administración';
  $('officeName').textContent = session.peaje || 'Administración central';
  if (window.lucide) window.lucide.createIcons();
  $('month').innerHTML = months.map((name,i)=>`<option value="${i}">${name}</option>`).join('');
  $('month').value = now.getMonth();
  $('year').innerHTML = `<option>${now.getFullYear()}</option>`;
  ['year','month','peaje'].forEach(id=>$(id).addEventListener('change',render));
  $('logout').addEventListener('click',()=> ZimaUI.confirmLogout({redirect:'login.html'}));
  load();
    window.addEventListener('focus', () => { if (!document.hidden) load(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
    window.setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
