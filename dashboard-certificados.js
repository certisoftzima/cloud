(async () => {
  if (!await ZimaAccess.ready) return;
  'use strict';
  const $ = id => document.getElementById(id);
  const api = 'https://script.google.com/macros/s/AKfycby9Y0LWOemrUPI4DkisFSA0S7CNv0Iwiq01juVyE09RxPuWi-m6l5WhjHIF1PxQR5jQJg/exec';
  const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const now = new Date();
  const money = n => new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = c => String(c.fechaHasta || c.fechaRecaudo || c.fechaDesde || '');
  const session = window.ZimaUI.getSupportSession();
  let rows = [];
  let loaded = false;
  let loading = false;
  function percentage(value) { return value === null ? 'Sin base de comparación' : `${value > 0 ? '+' : ''}${value.toLocaleString('es-CO',{maximumFractionDigits:1})} %`; }
  function delta(value) { return `${value > 0 ? '+' : value < 0 ? '−' : ''}${money(Math.abs(value))}`; }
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
      const p = i ? result.meses[i-1] : totals(year-1).meses[11];
      const d = DashboardCertificados.variacion(m.total,p.total);
      return `<tr><td>${months[i]}</td><td>${m.cantidad}</td><td>${money(m.total)}</td><td class="${d.diferencia<0?'down':d.diferencia>0?'up':''}">${delta(d.diferencia)}</td><td>${percentage(d.porcentaje)}</td></tr>`;
    }).join('');
    const recent = result.certificados.filter(c => Number(date(c).slice(5,7))-1 === month).sort((a,b) => date(b).localeCompare(date(a)));
    $('recent').innerHTML = recent.length ? recent.map(c => `<tr><td>${esc(c.id)}</td><td>${esc(c.peaje)}</td><td>${esc(c.fechaDesde || c.fechaRecaudo)} a ${esc(c.fechaHasta || c.fechaRecaudo)}</td><td>${money(Number(c.totalRecaudoTransbank))}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No hay certificados aprobados para este mes y peaje.</td></tr>';
    draw(result,year,month);
  }
  function draw(result,year,month) {
    if (!result.certificados.length) { $('chart').innerHTML = '<div class="empty">Todavía no hay certificados aprobados para estos filtros.</div>'; return; }
    const maximum = Math.max(...result.meses.map(m=>m.total),1);
    const y = value => 250-value/maximum*200;
    const compact = value => new Intl.NumberFormat('es-CO',{notation:'compact',maximumFractionDigits:1}).format(value);
    const grid = Array.from({length:5},(_,i) => `<line x1="90" x2="990" y1="${50+i*50}" y2="${50+i*50}" stroke="#e6edf5"/><text x="78" y="${54+i*50}" text-anchor="end">$ ${compact(maximum*(1-i/4))}</text>`).join('');
    const bars = result.meses.map((m,i) => `<g><title>${months[i]}: ${money(m.total)} · ${m.cantidad} certificados</title><rect class="bar ${i===month?'current':''}" x="${108+i*73}" y="${y(m.total)}" width="32" height="${250-y(m.total)}" rx="4"/><text x="${124+i*73}" y="278" text-anchor="middle">${months[i].slice(0,3)}</text></g>`).join('');
    const points = result.meses.map((m,i)=>`${124+i*73},${y(m.total)}`).join(' ');
    $('chart').innerHTML = `<svg class="chart" viewBox="0 0 1020 300" role="img" aria-labelledby="chartTitle chartDescription"><title id="chartTitle">Montos certificados en ${year}</title><desc id="chartDescription">Evolución mensual en pesos colombianos. Los valores exactos y las variaciones están en la tabla de comparación mensual.</desc>${grid}${bars}<polyline points="${points}" fill="none" stroke="#174f83" stroke-width="2"/>${result.meses.map((m,i)=>`<circle class="point" cx="${124+i*73}" cy="${y(m.total)}" r="4"/>`).join('')}</svg>`;
  }
  async function load() {
    if (loading) return;
    loading = true;
    ZimaUI.busy('refresh',true,'Actualizando…');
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
    } finally { loading=false; ZimaUI.busy('refresh',false); }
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
  $('refresh').addEventListener('click',load);
  $('logout').addEventListener('click',()=> ZimaUI.confirmLogout({redirect:'login.html'}));
  load();
})();
