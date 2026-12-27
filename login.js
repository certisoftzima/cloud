(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const API_URL = ZimaUI.apiUrl;
  const loginForm = $('loginForm'), changeForm = $('passwordChangeForm');
  const modal = $('loginSuccessModal');
  // El portal solo anticipa el color. La sesión confirmada determina el rol.
  if(new URLSearchParams(location.search).get('portal')==='granadmin')document.body.classList.add('cert-admin-login');
  let busy = false, signedIn = false;
  localStorage.setItem('ZIMA_API_URL', API_URL);

  function message(text, type = 'error') {
    $('status').className = 'status ' + type;
    $('status').textContent = text;
  }
  try {
    const reason=sessionStorage.getItem('ZIMA_LOGOUT_REASON');
    if(reason){message(reason);sessionStorage.removeItem('ZIMA_LOGOUT_REASON')}
  } catch(e) {}
  function loading(active, changing = false) {
    const form = changing ? changeForm : loginForm;
    const button = $(changing ? 'savePasswordButton' : 'loginButton');
    busy = active;
    button.disabled = active || signedIn;
    button.classList.toggle('is-loading', active);
    button.setAttribute('aria-busy', String(active));
    form.setAttribute('aria-busy', String(active));
    form.inert = active || signedIn;
    $('requestFeedback').hidden = !changing || !active;
    $('requestFeedbackText').textContent = active && changing ? 'Guardando tu nueva contraseña…' : '';
    if (changing) return;
    const open = active || signedIn;
    modal.classList.toggle('open', open);
    modal.setAttribute('aria-hidden', String(!open));
    if (active) {
      modal.classList.remove('is-complete');
      $('loginLoadingTitle').textContent = 'Validando tu acceso';
      $('loginSuccessText').textContent = 'Estamos preparando tu espacio de trabajo.';
      $('loginLoadingStatus').textContent = 'Conexión segura con CERTISOFZIMA';
    }
  }
  async function request(payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(API_URL, {
        method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify(payload), signal: controller.signal, redirect: 'follow'
      });
      if (!response.ok) throw Error('No fue posible conectar con el servidor. Intenta nuevamente.');
      const result = await response.json();
      if (!result || typeof result.ok !== 'boolean') throw Error('El servidor no devolvió una respuesta válida.');
      return result;
    } finally { clearTimeout(timeout); }
  }
  function saveSession(result) {
    const user = Object.assign({}, result.usuarioData || {}, result);
    const token = result.token || result.sessionToken || (typeof result.sesion === 'string' ? result.sesion : '');
    if (!token) throw Error('El servidor no confirmó la sesión. Intenta ingresar nuevamente.');
    const session = {};
    for (const key of ['usuario','nombre','rol','peaje','estado','foto','email','telefono','cargo']) session[key] = user[key] || '';
    session.token = token;
    session.sessionToken = token;
    session.loginAt = user.loginAt || new Date().toISOString();
    session.permisos = Array.isArray(user.permisos) ? user.permisos : [];
    session.permisosEdicionReportes = Array.isArray(user.permisosEdicionReportes) ? user.permisosEdicionReportes : [];
    session.granAdmin = user.granAdmin === true;
    const serialized = JSON.stringify(session);
    for (const key of ['ZIMA360_SESION','ZIMA_SESION','ZIMA_SESSION']) localStorage.setItem(key, serialized);
    for (const key of ['usuario','nombre','rol','peaje','foto','email','telefono','cargo']) localStorage.setItem('ZIMA360_' + key.toUpperCase(), session[key]);
    for (const key of ['ZIMA_SESSION_TOKEN','ZIMA360_SESSION_TOKEN','ZIMA_TOKEN']) localStorage.setItem(key, token);
    localStorage.setItem('ZIMA_SESION_ESTADO', 'ACTIVA');
    localStorage.setItem('ZIMA_USER_NAME', session.nombre);
    localStorage.setItem('ZIMA_PEAJE', session.peaje);
    localStorage.setItem('ZIMA_ACTIVITY_' + token, String(Date.now()));
    sessionStorage.setItem('ZIMA360_SESION', serialized);
    sessionStorage.setItem('ZIMA_SESSION_TOKEN', token);
    sessionStorage.setItem('ZIMA_SHOW_WELCOME', '1');
    return session;
  }
  function requirePasswordChange(usuario) {
    changeForm.reset();
    $('changeUsuario').value = usuario;
    $('passwordActual').value = $('password').value;
    $('password').value = '';
    loginForm.hidden = true;
    changeForm.hidden = false;
    message('', '');
    $('newPassword').focus();
  }
  $('togglePassword').addEventListener('click', () => {
    const show = $('password').type === 'password';
    $('password').type = show ? 'text' : 'password';
    $('togglePassword').setAttribute('aria-pressed', String(show));
    const label = (show ? 'Ocultar' : 'Mostrar') + ' contraseña';
    $('togglePassword').setAttribute('aria-label', label);
    $('togglePassword').title = label;
    $('togglePassword').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>' + (show ? '<path d="m3 3 18 18"/>' : '') + '</svg>';
  });
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || signedIn || !loginForm.reportValidity()) return;
    message('', '');
    loading(true);
    try {
      const usuario = $('usuario').value.trim();
      const result = await request({action: 'login', usuario, password: $('password').value, portal: new URLSearchParams(location.search).get('portal') || ''});
      if (result.requiereCambioContrasena || result.cambioContrasenaObligatorio || result.cambiarContrasena || result.requiereCambioPassword) {
        requirePasswordChange(result.usuario || usuario);
        return;
      }
      if (!result.ok) { message(result.mensaje || result.error || 'Usuario o contraseña incorrectos.'); return; }
      const session = saveSession(result);
      document.body.classList.toggle('cert-admin-login',session.granAdmin);
      signedIn = true;
      $('password').value = '';
      $('loginButtonText').textContent = 'ACCESO CORRECTO';
      $('loginLoadingTitle').textContent = 'Todo listo para comenzar';
      $('loginSuccessText').textContent = 'Bienvenido, ' + (session.nombre || session.usuario) + '. Abriendo tu espacio de trabajo.';
      $('loginLoadingStatus').textContent = 'Acceso confirmado';
      modal.classList.add('is-complete');
      const routes = {peajesCrear:'peajes.html',peajesEditar:'peajes.html',peajesEliminar:'peajes.html',panel:'dashboard.html', certificados:'certificacion-recaudo.html', historial:'historial-certificados.html', soporte:'soporte.html', usuarios:'usuarios.html', tarifasFosevi:'ajuste-fosevi.html', ingresoTransbank:'ingreso-transbank.html', auditoriaValores:'auditoria-valores.html'};
      setTimeout(() => { location.href = session.granAdmin ? 'dashboard.html' : session.permisos.map(p => routes[p]).find(Boolean) || 'dashboard.html'; }, 900);
    } catch (error) {
      message(error.name === 'AbortError' ? 'La conexión está tardando demasiado. Intenta ingresar nuevamente.' : error.message || 'No fue posible conectar. Revisa tu conexión e intenta nuevamente.');
    } finally {
      loading(false);
      if (!signedIn && !loginForm.hidden) $('password').focus();
    }
  });
  changeForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !changeForm.reportValidity()) return;
    const nueva = $('newPassword').value, actual = $('passwordActual').value;
    if (nueva.trim().length < 12) return message('La nueva contraseña debe tener al menos 12 caracteres.');
    if (nueva !== $('confirmPassword').value) return message('Las contraseñas no coinciden.');
    if (nueva === actual) return message('La nueva contraseña debe ser diferente de la actual.');
    loading(true, true);
    try {
      const result = await request({action:'renovarcontrasena', usuario:$('changeUsuario').value, passwordActual:actual, nuevaContrasena:nueva, confirmarContrasena:$('confirmPassword').value});
      if (!result.ok) return message(result.error || result.mensaje || 'No se pudo guardar la contraseña.');
      $('usuario').value = $('changeUsuario').value;
      changeForm.reset(); changeForm.hidden = true; loginForm.hidden = false;
      $('password').value = ''; $('password').focus();
      message('Contraseña guardada. Ingresa con tu nueva contraseña.', 'success');
    } catch (error) {
      message('No se pudo confirmar el guardado. Revisa tu conexión; si se guardó, ingresa con la nueva contraseña.');
    } finally { loading(false, true); }
  });
})();
