const fs=require('fs'),p='certisoft/certisoft/';
let html=fs.readFileSync(p+'historial-certificados.html','utf8');
html=html.replace('<body class="cert-menu-pending">','<body class="historial-page jefe-menu-limpio cert-menu-pending">');
const start=html.indexOf('<div class="page">'),end=html.indexOf('</main>',start);
if(start<0||end<0)throw Error('Página no encontrada');
html=html.slice(0,start)+`<div class="page">
 <button id="refreshBtn" type="button" hidden>Actualizar</button>
 <div class="notice" id="notice" role="status"></div>
 <section class="panel" id="historyPanel" aria-label="Historial de certificados"><div id="history" aria-busy="true">
  <div class="ledger-toolbar"><div><h2>Historial de certificados</h2><p>Consulta y gestión de certificados de recaudo</p></div></div>
  <div class="ledger-tools"><button class="small-btn ledger-export" type="button" disabled>Exportar CSV</button><a class="small-btn" href="certificacion-recaudo.html">Generar certificado</a><button class="small-btn" type="button" disabled>Actualizando…</button><label class="ledger-search"><span class="sr-only">Buscar certificados</span><input type="search" placeholder="Buscar por consecutivo, peaje o fecha" disabled></label></div>
  <div class="ledger-loading" role="status">Preparando historial…</div>
  <div class="ledger-table-wrap"><table class="ledger-table"><thead><tr>${['Consecutivo','Peaje','Desde','Hasta','Entregado','FOSEVI','Valor total','Estado','Acciones'].map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody><tr><td colspan="9" class="empty">Validando acceso a los certificados…</td></tr></tbody></table></div>
 </div></section>
 </div>`+html.slice(end);
html=html.replaceAll('20261222-tabla-carga2','20261222-tabla-inicio3');
fs.writeFileSync(p+'historial-certificados.html',html);
let js=fs.readFileSync(p+'certificados-historial.js','utf8');
const renderEnd=js.indexOf('\nasync function anular');
js='function pintarHistorial(){\n ZimaHistorialTabla.render(certificados);\n}\n'+js.slice(renderEnd);
fs.writeFileSync(p+'certificados-historial.js',js);
