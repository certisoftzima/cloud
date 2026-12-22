const fs=require('fs'),p='certisoft/certisoft/login.html';const old=fs.readFileSync(p,'utf8');let forms=old.slice(old.indexOf('      <form id="loginForm">'),old.indexOf('      <div class="connection">'));
const paths={person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',key:'<circle cx="8" cy="9" r="5"/><path d="m12 13 8 8m-4-4 3-3m-6 0 3-3"/>'};
const svg=(key,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[key]+'</svg>';
forms=forms.replace(/<i class="bi ([^"]+)" aria-hidden="true"><\/i>/g,(_,classes)=>{const key=classes.includes('person')?'person':classes.includes('eye')?'eye':classes.includes('box-arrow')?'arrow':classes.includes('key')?'key':classes.includes('shield')||classes.includes('check')?'shield':'lock';return svg(key,classes.includes('field-icon')?'field-icon':classes.includes('button-icon')?'button-icon':'')});
forms=forms.replace('Ingrese su usuario','Tu usuario de acceso').replace('Ingrese su contrase&ntilde;a','Tu contrase&ntilde;a').replace('id="loginButtonText">INGRESAR','id="loginButtonText">Ingresar a mi espacio');
const html=`<!doctype html>
<html lang="es">
<head>
 <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="theme-color" content="#fafaf6"><link rel="manifest" href="manifest.webmanifest">
 <link rel="icon" type="image/svg+xml" href="img/certisoft-favicon.svg">
 <title>CERTISOFZIMA · Iniciar sesi\u00f3n</title>
 <link rel="stylesheet" href="login-lobby.css?v=20261222-lobby1">
</head>
<body class="login-lobby">
 <a class="skip-link" href="#acceso">Ir al formulario de acceso</a>
 <header class="lobby-header">
  <div class="logo-container"><img class="logo" src="img/logo-zima-menu.png" width="63" height="56" alt="ZIMA Seguridad"><div class="brand-copy"><h1>CERTISOFZIMA</h1><span>Gesti\u00f3n de certificados</span></div></div>
  <div class="lobby-header-right"><span class="lobby-edition">UNA FORMA M\u00c1S CLARA DE GESTIONAR</span><a href="#acceso" class="lobby-access-link">Tu espacio ${svg('arrow')}</a></div>
 </header>
 <main class="lobby-main">
  <section class="lobby-story" aria-labelledby="lobby-title">
   <p class="lobby-eyebrow"><span></span> HECHO PARA TU OPERACI\u00d3N</p>
   <h2 id="lobby-title">Cada recaudo.<br>Cada detalle.<br><span>Todo en orden.</span></h2>
   <p class="lobby-description">De tus informes al certificado.<br>Un espacio para revisar, comparar y avanzar<br class="desktop-break"> con claridad.</p>
   <div class="lobby-workflow" aria-label="Flujo de certificaci\u00f3n"><span><b>01</b> Carga</span><i aria-hidden="true"></i><span><b>02</b> Verifica</span><i aria-hidden="true"></i><span><b>03</b> Certifica</span></div>
   <svg class="lobby-ribbons" viewBox="0 0 760 250" fill="none" aria-hidden="true"><path d="M-90 80C75 282 335 253 531 77" stroke="#f5d83b" stroke-width="44" stroke-linecap="round"/><path d="M-60 82C38 180 106 210 189 215" stroke="#8763ba" stroke-width="27" stroke-linecap="round"/><path d="M88 98c110 98 247 97 355 30" stroke="#5dc7d5" stroke-width="24" stroke-linecap="round"/><path d="M480 240c45-141 136-177 258-153" stroke="#1c9c81" stroke-width="29" stroke-linecap="round"/></svg>
  </section>
  <section class="login-wrapper" id="acceso" aria-labelledby="access-title">
   <div class="lobby-card-accent" aria-hidden="true"><span></span><span></span><span></span></div>
   <div class="login-card">
    <div class="access-heading"><p class="access-eyebrow">TU ESPACIO DE TRABAJO</p><h2 id="access-title">Qu\u00e9 bueno verte.</h2><p>Ingresa y continuemos con lo importante.</p></div>
    ${forms}
    <p class="login-account-help">\u00bfNecesitas acceso? Solic\u00edtalo al administrador de tu equipo.</p>
    <div class="connection">${svg('shield')}<span>Acceso para usuarios autorizados</span></div>
   </div>
   <p class="lobby-card-caption">Los detalles hacen la diferencia. T\u00fa tambi\u00e9n.</p>
  </section>
 </main>
 <footer class="lobby-footer"><span>CERTISOFZIMA <span aria-hidden="true">/</span> <span class="menu-version">v3.3.0</span></span><span class="made-in-colombia"><span class="colombia-flag" role="img" aria-label="Bandera de Colombia"></span> Hecho en Colombia</span><span>ZIMA SEGURIDAD LTDA.</span></footer>
 <div class="login-success-modal" id="loginSuccessModal" aria-hidden="true">
  <div class="login-success-box" role="status" aria-live="polite" aria-atomic="true">
   <p class="login-loading-brand">CERTISOFZIMA</p><div class="login-loading-emblem"><img class="login-loading-logo" src="img/logo-zima-menu.png" alt="" width="126" height="112"></div>
   <h2 class="login-loading-heading" id="loginLoadingTitle">Estamos validando tu acceso</h2><p class="login-loading-description" id="loginSuccessText">Un momento, estamos conectando con tu espacio de trabajo.</p>
   <div class="login-loading-progress" aria-hidden="true"><span></span></div><div class="login-loading-status"><span class="login-loading-dot" aria-hidden="true"></span><span id="loginLoadingStatus">Conectando con CERTISOFZIMA</span></div>
  </div>
 </div>
 <script src="zima-ui.js?v=20261222-workspace1"></script><script src="login.js?v=20261222-lobby1"></script>
</body>
</html>
`;
fs.writeFileSync(p,html);
const js='certisoft/certisoft/login.js';let s=fs.readFileSync(js,'utf8');s=s.replace("$('togglePassword').innerHTML = '<i class=\"bi bi-eye' + (show ? '-slash' : '') + '\" aria-hidden=\"true\"></i>';","$('togglePassword').innerHTML = '<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>' + (show ? '<path d=\"m3 3 18 18\"/>' : '') + '</svg>';");fs.writeFileSync(js,s);
