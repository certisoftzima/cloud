/* CERTISOFZIMA: certificados manuales, accesos por usuario y soporte. */
const ZIMA = {
  "VERSION": "4.1.0",
  "SPREADSHEET_PROPERTY": "ZIMA_SPREADSHEET_ID",
  "SHEET_AUDITORIA": "AUDITORIA",
  "SHEET_CONFIG": "CONFIG",
  "SHEET_USUARIOS": "USUARIOS",
  "SHEET_SOPORTE": "SOPORTE",
  "SHEET_CERTIFICADOS_RECAUDO": "CERTIFICADOS_RECAUDO",
  "SHEET_TARIFAS_FOSEVI": "TARIFAS_FOSEVI",
  "SHEET_VALORES_DIARIOS": "VALORES_DIARIOS",
  "CUENTA_AHORRO_NORDESTE": "69000005276",
  "SESSION_PREFIX": "ZIMA_SESSION_",
  "SESSION_SECONDS": 21600,
  "USUARIOS_HEADERS": [
    "ID",
    "USUARIO",
    "CONTRASENA",
    "NOMBRE",
    "ROL",
    "PEAJE",
    "ESTADO",
    "FECHA_CREACION",
    "ULTIMO_INGRESO",
    "EMAIL",
    "TELEFONO",
    "CARGO",
    "FOTO",
    "FECHA_CAMBIO_CONTRASENA",
    "HABILITADO_CERTIFICADOS",
    "PERMISOS_CERTIFICADOS",
    "PEAJES_CERTIFICADOS"
  ],
  "SOPORTE_HEADERS": [
    "timestamp",
    "tipo",
    "titulo",
    "mensaje",
    "pagina",
    "usuario",
    "nombre",
    "rol",
    "peaje",
    "navegador",
    "captura",
    "estado"
  ],
  "CERTIFICADOS_RECAUDO_HEADERS": [
    "ID",
    "PERIODO",
    "PEAJE",
    "CUENTA_AHORRO",
    "REFERENCIA_TRANSBANK",
    "OBSERVACION",
    "DETALLE_JSON",
    "TOTAL_PLANILLAS",
    "TOTAL_RECAUDO_TRANSBANK",
    "TOTAL_IPREV_TRANSBANK",
    "VALOR_NETO_TRANSBANK",
    "ESTADO_IPREV",
    "ESTADO",
    "CREADO_POR",
    "CREADO_POR_NOMBRE",
    "CREADO_EN",
    "FECHA_RECAUDO",
    "FECHA_ABONO",
    "APROBADO_POR",
    "APROBADO_POR_NOMBRE",
    "APROBADO_EN",
    "FECHA_DESDE",
    "FECHA_HASTA",
    "ANULADO_POR",
    "ANULADO_EN",
    "MOTIVO_ANULACION"
  ],
  "TARIFAS_FOSEVI_HEADERS": ["ANIO","VALOR_POR_VEHICULO","ACTUALIZADO_POR","ACTUALIZADO_EN"],
  "VALORES_DIARIOS_HEADERS": ["ID","FECHA","ANIO","PEAJE","VEHICULOS","TARIFA_FOSEVI","TOTAL_FOSEVI","VALOR_TRANSBANK","CREADO_POR","CREADO_EN","ACTUALIZADO_POR","ACTUALIZADO_EN"]
};
const TICKET_HEADERS = ["id","requestId","fecha","usuario","nombre","peaje","email","categoria","prioridad","titulo","mensaje","estado","respuesta","updatedAt","conversacion"];
// Se reutiliza únicamente durante esta ejecución, sin cachear permisos entre solicitudes.
let ZIMA_SPREADSHEET_RUNTIME_ = null;

// Ejecutar desde el editor de Apps Script, una sola vez.
// Antes, agregar ZIMA_ADMIN_PASSWORD_INICIAL en Propiedades de la secuencia de comandos.
// Opcionales: ZIMA_ADMIN_USUARIO_INICIAL (granadmin), ZIMA_ADMIN_NOMBRE_INICIAL.
function configurarPrimerGranAdmin(){
 const props=PropertiesService.getScriptProperties();
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  if(props.getProperty('ZIMA_PRIMER_ADMIN_CONFIGURADO')==='SI')return {ok:true,message:'El primer gran administrador ya fue configurado. Ingrese con su cuenta; no se cambió su contraseña.'};
  const usuario=String(props.getProperty('ZIMA_ADMIN_USUARIO_INICIAL')||'granadmin').trim();
  const nombre=String(props.getProperty('ZIMA_ADMIN_NOMBRE_INICIAL')||'Gran Administrador').trim();
  const password=String(props.getProperty('ZIMA_ADMIN_PASSWORD_INICIAL')||'');
  if(!/^[a-zA-Z0-9._-]{3,80}$/.test(usuario))throw Error('El usuario debe tener entre 3 y 80 letras, números, puntos, guiones o guiones bajos.');
  if(password.trim().length<12)throw Error('Agregue la propiedad ZIMA_ADMIN_PASSWORD_INICIAL con su contraseña de al menos 12 caracteres y vuelva a ejecutar configurarPrimerGranAdmin.');
  let id=String(props.getProperty(ZIMA.SPREADSHEET_PROPERTY)||'').trim();
  if(!id){
   const ss=SpreadsheetApp.getActiveSpreadsheet()||SpreadsheetApp.create('CERTISOFZIMA · Certificados');
   id=ss.getId();props.setProperty(ZIMA.SPREADSHEET_PROPERTY,id);
  }
  const configuracion=setupSistema(id);
  const sh=prepararHojaUsuarios_(getSpreadsheet_());
  const existentes=obtenerUsuariosDesdeHoja_(sh);
  if(existentes.some(esGranAdministrador_))throw Error('Ya existe un gran administrador. Ingrese con esa cuenta; no se creó ni modificó otro administrador.');
  if(existentes.some(function(u){return String(u.USUARIO||'').trim().toLowerCase()===usuario.toLowerCase()}))throw Error('Ese usuario ya existe. Elija otro ZIMA_ADMIN_USUARIO_INICIAL; no se modificó la cuenta existente.');
  const now=new Date();
  const item={ID:Utilities.getUuid(),USUARIO:usuario,CONTRASENA:hashContrasena_(password),NOMBRE:nombre,ROL:'GRAN_ADMIN',PEAJE:'TODOS',ESTADO:'ACTIVO',FECHA_CREACION:now,FECHA_CAMBIO_CONTRASENA:now,CARGO:'Gran Administrador',HABILITADO_CERTIFICADOS:'SI',PERMISOS_CERTIFICADOS:JSON.stringify(['panel','certificados','historial','soporte','usuarios'])};
  const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(h){return String(h).trim()});
  sh.appendRow(headers.map(function(h){const value=item[h]==null?'':item[h];return typeof value==='string'&&/^[=+@-]/.test(value)?"'"+value:value}));
  SpreadsheetApp.flush();
  props.setProperty('ZIMA_GRAN_ADMIN_USUARIO',usuario);
  props.setProperty('ZIMA_PRIMER_ADMIN_CONFIGURADO','SI');
  props.deleteProperty('ZIMA_ADMIN_PASSWORD_INICIAL');
  const resultado={ok:true,usuario:usuario,spreadsheetUrl:configuracion.spreadsheetUrl,message:'Gran administrador creado con acceso completo. Ingrese al sistema y abra Usuarios y permisos para habilitar a Recaudo, Beatriz y Soporte.'};
  console.log(JSON.stringify(resultado));
  return resultado;
 }finally{lock.releaseLock()}
}

function setupSistema(spreadsheetId){
 const props=PropertiesService.getScriptProperties();
 const entrada=String(spreadsheetId||props.getProperty(ZIMA.SPREADSHEET_PROPERTY)||'').trim();
 const enlace=entrada.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
 const id=enlace?enlace[1]:entrada;
 let ss=null;
 if(id){
  try{ss=SpreadsheetApp.openById(id)}catch(error){throw Error('No se pudo abrir la base configurada. Revise ZIMA_SPREADSHEET_ID y los permisos sobre esa hoja. No se cambió la base.')}
 }else{
  ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss)throw Error('Falta vincular la base existente. En Configuración del proyecto > Propiedades de la secuencia de comandos, agregue ZIMA_SPREADSHEET_ID con el ID de su hoja de cálculo y vuelva a ejecutar setupSistema. También puede ejecutar esta función desde un proyecto vinculado a esa hoja.');
 }
 props.setProperty(ZIMA.SPREADSHEET_PROPERTY,ss.getId());
 prepararHojaUsuarios_(ss);prepararHojaCertificadosRecaudo_(ss);prepararHojaAuditoria_(ss);prepararHojaSoporte_(ss);prepararHojaTarifasFosevi_(ss);prepararHojaValoresDiarios_(ss);hojaTickets_();
 return {ok:true,version:ZIMA.VERSION,spreadsheetId:ss.getId(),spreadsheetUrl:ss.getUrl(),message:'Certificados configurados. Los usuarios existentes se conservan; el gran administrador habilita sus accesos.'};
}

function prepararHojaAuditoria_(ss) {

  let sh =
    ss.getSheetByName(
      ZIMA.SHEET_AUDITORIA
    );

  if (!sh) {
    sh = ss.insertSheet(
      ZIMA.SHEET_AUDITORIA
    );
  }

  if (sh.getLastRow() === 0) {

    sh
      .getRange(
        1,
        1,
        1,
        7
      )
      .setValues([[
        'timestamp',
        'accion',
        'id',
        'codigo',
        'usuario',
        'detalle',
        'email'
      ]]);

    sh.setFrozenRows(1);

    sh
      .getRange(
        1,
        1,
        1,
        7
      )
      .setFontWeight('bold');
  }

  return sh;
}

function prepararHojaUsuarios_(ss) {

  let sh =
    ss.getSheetByName(
      ZIMA.SHEET_USUARIOS
    );

  if (!sh) {
    sh = ss.insertSheet(
      ZIMA.SHEET_USUARIOS
    );
  }

  if (sh.getLastRow() === 0) {

    sh
      .getRange(
        1,
        1,
        1,
        ZIMA.USUARIOS_HEADERS.length
      )
      .setValues([
        ZIMA.USUARIOS_HEADERS
      ]);

    sh
      .getRange(
        1,
        1,
        1,
        ZIMA.USUARIOS_HEADERS.length
      )
      .setFontWeight('bold');

    sh.setFrozenRows(1);
  }

  const currentHeaders =
    sh
      .getRange(
        1,
        1,
        1,
        Math.max(
          sh.getLastColumn(),
          1
        )
      )
      .getValues()[0]
      .map(function(header) {
        return String(header || '').trim();
      });

  ZIMA.USUARIOS_HEADERS.forEach(function(header) {
    if (currentHeaders.indexOf(header) === -1) {
      sh
        .getRange(
          1,
          sh.getLastColumn() + 1
        )
        .setValue(header)
        .setFontWeight('bold');
      currentHeaders.push(header);
    }
  });

  return sh;
}

function prepararHojaSoporte_(ss) {

  let sh =
    ss.getSheetByName(
      ZIMA.SHEET_SOPORTE
    );

  if (!sh) {
    sh = ss.insertSheet(
      ZIMA.SHEET_SOPORTE
    );
  }

  if (sh.getLastRow() === 0) {
    sh
      .getRange(
        1,
        1,
        1,
        ZIMA.SOPORTE_HEADERS.length
      )
      .setValues([
        ZIMA.SOPORTE_HEADERS
      ]);

    sh.setFrozenRows(1);

    sh
      .getRange(
        1,
        1,
        1,
        ZIMA.SOPORTE_HEADERS.length
      )
      .setFontWeight('bold');
  }

  return sh;
}

function prepararHojaCertificadosRecaudo_(ss) {
  let sh = ss.getSheetByName(ZIMA.SHEET_CERTIFICADOS_RECAUDO);
  if (!sh) sh = ss.insertSheet(ZIMA.SHEET_CERTIFICADOS_RECAUDO);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, ZIMA.CERTIFICADOS_RECAUDO_HEADERS.length)
      .setValues([ZIMA.CERTIFICADOS_RECAUDO_HEADERS]);
  } else {
    const headers = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(function(value) { return String(value || '').trim(); });
    ZIMA.CERTIFICADOS_RECAUDO_HEADERS.forEach(function(header) {
      if (headers.indexOf(header) === -1) {
        sh.getRange(1, sh.getLastColumn() + 1).setValue(header).setFontWeight('bold');
        headers.push(header);
      }
    });
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, ZIMA.CERTIFICADOS_RECAUDO_HEADERS.length).setFontWeight('bold');
  return sh;
}

function prepararHojaTarifasFosevi_(ss){
 let sh=ss.getSheetByName(ZIMA.SHEET_TARIFAS_FOSEVI);if(!sh)sh=ss.insertSheet(ZIMA.SHEET_TARIFAS_FOSEVI);
 if(!sh.getLastRow())sh.getRange(1,1,1,ZIMA.TARIFAS_FOSEVI_HEADERS.length).setValues([ZIMA.TARIFAS_FOSEVI_HEADERS]);
 else{const headers=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0].map(String);ZIMA.TARIFAS_FOSEVI_HEADERS.forEach(function(h){if(headers.indexOf(h)<0){sh.getRange(1,sh.getLastColumn()+1).setValue(h);headers.push(h)}})}
 sh.setFrozenRows(1);return sh;
}

function prepararHojaValoresDiarios_(ss){
 let sh=ss.getSheetByName(ZIMA.SHEET_VALORES_DIARIOS);if(!sh)sh=ss.insertSheet(ZIMA.SHEET_VALORES_DIARIOS);
 if(!sh.getLastRow())sh.getRange(1,1,1,ZIMA.VALORES_DIARIOS_HEADERS.length).setValues([ZIMA.VALORES_DIARIOS_HEADERS]);
 else{const headers=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0].map(String);ZIMA.VALORES_DIARIOS_HEADERS.forEach(function(h){if(headers.indexOf(h)<0){sh.getRange(1,sh.getLastColumn()+1).setValue(h);headers.push(h)}})}
 sh.setFrozenRows(1);return sh;
}

function leerConfigMap_(
  sh
) {

  const map = {};

  if (
    !sh ||
    sh.getLastRow() < 2
  ) {
    return map;
  }

  const values =
    sh
      .getRange(
        1,
        1,
        sh.getLastRow(),
        Math.max(
          sh.getLastColumn(),
          2
        )
      )
      .getValues();

  values.slice(1).forEach(
    function(row) {

      const key =
        String(
          row[0] ||
          ''
        )
          .trim()
          .toUpperCase();

      if (key) {
        map[key] =
          row[1];
      }
    }
  );

  return map;
}

function obtenerValorConfig_(
  parametro
) {

  try {

    const ss =
      getSpreadsheet_();

    const sh =
      ss.getSheetByName(
        ZIMA.SHEET_CONFIG
      );

    const config =
      leerConfigMap_(
        sh
      );

    return String(
      config[
        String(
          parametro ||
          ''
        )
          .trim()
          .toUpperCase()
      ] ||
      ''
    ).trim();

  } catch (e) {

    return '';
  }
}

function crearUsuariosIniciales_(){/* Se conservan las cuentas existentes; no se crean cuentas ni contraseñas predeterminadas. */}

function obtenerUsuariosDesdeHoja_(sh) {

  if (
    !sh ||
    sh.getLastRow() < 2
  ) {
    return [];
  }

  const cantidadColumnas =
    Math.max(sh.getLastColumn(), ZIMA.USUARIOS_HEADERS.length);

  const datos =
    sh
      .getRange(
        1,
        1,
        sh.getLastRow(),
        cantidadColumnas
      )
      .getValues();

  const encabezados =
    datos.shift();

  return datos
    .filter(function(fila) {

      return String(
        fila[1] || ''
      ).trim() !== '';

    })
    .map(function(fila) {

      const obj = {};

      encabezados.forEach(
        function(campo, indice) {

          obj[String(campo || '').trim()] =
            fila[indice];

        }
      );

      return obj;
    });
}

function comprobarCredenciales_(usuario,password){
 const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
 const props=PropertiesService.getScriptProperties(),key='LOGIN_GUARD_'+hashContrasena_(String(usuario||'').trim().toLowerCase());
 let guard;try{guard=JSON.parse(props.getProperty(key)||'{}')}catch(e){guard={}}
 const now=Date.now();
 const u=buscarUsuario_(usuario);
 // El gran administrador conserva el acceso sin bloqueo por intentos fallidos.
 if(u&&esGranAdministrador_(u)){
 props.deleteProperty(key);
 return verificarContrasena_(password,u.CONTRASENA)?{ok:true,cuenta:u}:{ok:false,mensaje:'Usuario o contraseña incorrectos.'};
 }
 if(Number(guard.until)>now)return {ok:false,mensaje:'Acceso bloqueado temporalmente. Intenta en '+Math.ceil((guard.until-now)/60000)+' minutos.'};
 if(!u||!verificarContrasena_(password,u.CONTRASENA)){
 guard.failures=Number(guard.failures||0)+1;
 if(guard.failures>=5){guard.level=Math.min(6,Number(guard.level||0)+1);guard.until=now+30*60000*Math.pow(2,guard.level-1);guard.failures=0;}
 props.setProperty(key,JSON.stringify(guard));
 return {ok:false,mensaje:guard.until>now?'Acceso bloqueado por '+(30*Math.pow(2,guard.level-1))+' minutos.':'Usuario o contraseña incorrectos.'};
 }
 props.deleteProperty(key);return {ok:true,cuenta:u};
 }finally{lock.releaseLock()}
}
function autenticarUsuario(usuario,password,portal){
 const credentials=comprobarCredenciales_(usuario,password);if(!credentials.ok)return credentials;
 const u=credentials.cuenta;
 if(estadoMantenimiento_().active&&!esGranAdministrador_(u))return {ok:false,code:'MAINTENANCE',mensaje:'El sistema se encuentra en mantenimiento. Espera a que finalice para ingresar.'};
 if(!cuentaHabilitada_(u))return {ok:false,mensaje:'Tu cuenta no está habilitada en Certificados. Solicita acceso al gran administrador.'};
 const r=autenticarUsuarioBase_(usuario,password,portal);
 if(r.ok){r.permisos=permisosCertificados_(u);r.permisosEdicionReportes=permisosEdicionReportes_(u);r.granAdmin=esGranAdministrador_(u);r.usuarioData.permisos=r.permisos;r.usuarioData.permisosEdicionReportes=r.permisosEdicionReportes;r.usuarioData.granAdmin=r.granAdmin;}
 return r;
}

function crearSesion_(usuarioSesion) {
  usuarioSesion=Object.assign({},usuarioSesion,{lastActivity:Date.now()});

  const token =
    Utilities.getUuid() +
    '-' +
    Utilities.getUuid();

  const cache =
    CacheService.getScriptCache();

  const accountKey='ZIMA_ACTIVE_'+hashContrasena_(String(usuarioSesion.usuario||'').trim().toLowerCase());
  const previous=cache.get(accountKey);
  if(previous)cache.remove(ZIMA.SESSION_PREFIX+previous);
  cache.put(accountKey,token,ZIMA.SESSION_SECONDS);
  cache.put(
    ZIMA.SESSION_PREFIX + token,
    JSON.stringify(
      usuarioSesion
    ),
    ZIMA.SESSION_SECONDS
  );

  return token;
}

function obtenerSesion_(token) {

  token =
    String(
      token || ''
    ).trim();

  if (!token) {
    return null;
  }

  const cache =
    CacheService.getScriptCache();

  const raw =
    cache.get(
      ZIMA.SESSION_PREFIX + token
    );

  if (!raw) {
    return null;
  }

  try {

    const session=JSON.parse(raw),now=Date.now();
    const accountKey='ZIMA_ACTIVE_'+hashContrasena_(String(session.usuario||'').trim().toLowerCase());
    if(cache.get(accountKey)!==token||!session.lastActivity||now-Number(session.lastActivity)>=300000){cache.remove(ZIMA.SESSION_PREFIX+token);return null;}
    session.lastActivity=now;
    cache.put(accountKey,token,ZIMA.SESSION_SECONDS);
    cache.put(ZIMA.SESSION_PREFIX+token,JSON.stringify(session),ZIMA.SESSION_SECONDS);
    return session;

  } catch (e) {

    return null;
  }
}

function cerrarSesion_(token) {

  token =
    String(
      token || ''
    ).trim();

  if (!token) {
    return {
      ok: true
    };
  }

  CacheService
    .getScriptCache()
    .remove(
      ZIMA.SESSION_PREFIX + token
    );

  return {
    ok: true,
    mensaje:
      'Sesión cerrada correctamente.'
  };
}

function obtenerContextoUsuario_(data){
 data=data||{};const token=String(data.token||data.sessionToken||data.sesion||'').trim();
 const s=obtenerSesion_(token);if(!s)return {ok:false,error:'La sesión ha expirado. Inicie sesión nuevamente.'};
 const u=buscarUsuario_(s.usuario);
 if(!u||String(u.ESTADO).toUpperCase()!=='ACTIVO'||!cuentaHabilitada_(u))return {ok:false,error:'Cuenta inactiva o sin acceso a Certificados.'};
 const cambio=new Date(u.FECHA_CAMBIO_CONTRASENA).getTime();if(cambio&&(!s.loginAt||new Date(s.loginAt).getTime()<cambio))return {ok:false,error:'La contraseña cambió. Inicie sesión nuevamente.'};
 return {ok:true,sesion:Object.assign({},s,{rol:u.ROL,peaje:u.PEAJE,nombre:u.NOMBRE,foto:obtenerFotoUsuarioPersistente_(u.USUARIO,u.FOTO),PEAJES_CERTIFICADOS:u.PEAJES_CERTIFICADOS||'',permisos:permisosCertificados_(u),permisosEdicionReportes:permisosEdicionReportes_(u),granAdmin:esGranAdministrador_(u)})};
}

function buscarUsuario_(usuario) {

  const ss =
    getSpreadsheet_();

  const sh = ss.getSheetByName(ZIMA.SHEET_USUARIOS);
  if(!sh)return null;

  const usuarios =
    obtenerUsuariosDesdeHoja_(sh);

  usuario =
    String(
      usuario || ''
    )
      .trim()
      .toLowerCase();

  for (
    let i = 0;
    i < usuarios.length;
    i++
  ) {

    const u =
      usuarios[i];

    if (
      String(
        u.USUARIO || ''
      )
        .trim()
        .toLowerCase() ===
      usuario
    ) {

      return u;
    }
  }

  return null;
}

function actualizarPerfilPropio_(datos) {

  datos =
    datos || {};

  const contexto =
    obtenerContextoUsuario_(
      datos
    );

  if (!contexto.ok) {
    return contexto;
  }

  const sesion =
    contexto.sesion;

  const ss =
    getSpreadsheet_();

  const sh =
    prepararHojaUsuarios_(ss);

  const headers =
    sh
      .getRange(
        1,
        1,
        1,
        sh.getLastColumn()
      )
      .getValues()[0]
      .map(function(header) {
        return String(header || '').trim();
      });

  const col = function(name) {
    const index =
      headers.indexOf(name);

    if (index === -1) {
      throw new Error(
        'Columna de usuario no configurada: ' +
        name
      );
    }

    return index + 1;
  };

  const datosHoja =
    sh.getDataRange()
      .getValues();

  const usuarioSesion =
    String(
      sesion.usuario ||
      ''
    )
      .trim()
      .toLowerCase();

  for (let i = 1; i < datosHoja.length; i++) {

    if (
      String(
        datosHoja[i][col('USUARIO') - 1] ||
        ''
      )
        .trim()
        .toLowerCase() !==
      usuarioSesion
    ) {
      continue;
    }

    const row =
      i + 1;

    const nombre =
      String(
        datos.nombre ||
        datosHoja[i][col('NOMBRE') - 1] ||
        sesion.nombre ||
        sesion.usuario ||
        ''
      ).trim();

    if (!nombre) {
      throw new Error(
        'El nombre es obligatorio.'
      );
    }

    const email =
      String(
        datos.email ||
        ''
      ).trim();

    const telefono =
      String(
        datos.telefono ||
        ''
      ).trim();

    const cargo =
      String(
        datos.cargo ||
        ''
      ).trim();

    const fotoUsuario =
      String(
        datos.foto ||
        ''
      ).trim();

    sh.getRange(row, col('NOMBRE')).setValue(nombre);
    sh.getRange(row, col('EMAIL')).setValue(email);
    sh.getRange(row, col('TELEFONO')).setValue(telefono);
    sh.getRange(row, col('CARGO')).setValue(cargo);
    sh.getRange(row, col('FOTO')).setValue(fotoUsuario);

    guardarFotoUsuarioPersistente_(
      sesion.usuario,
      fotoUsuario
    );

    const perfilActualizado = {
      ok: true,
      mensaje:
        'Datos guardados correctamente.',
      usuario:
        sesion.usuario,
      nombre:
        nombre,
      rol:
        datosHoja[i][col('ROL') - 1] ||
        sesion.rol ||
        '',
      peaje:
        datosHoja[i][col('PEAJE') - 1] ||
        sesion.peaje ||
        '',
      estado:
        datosHoja[i][col('ESTADO') - 1] ||
        sesion.estado ||
        '',
      email:
        email,
      telefono:
        telefono,
      cargo:
        cargo,
      foto:
        fotoUsuario
    };

    actualizarSesionCacheSiCorresponde_(
      datos,
      perfilActualizado
    );

    return perfilActualizado;
  }

  throw new Error(
    'Usuario no encontrado.'
  );
}

function fotoKeyUsuario_(
  usuario
) {

  return 'ZIMA_FOTO_' +
    String(usuario || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '_');
}

function guardarFotoUsuarioPersistente_(
  usuario,
  foto
) {

  const key =
    fotoKeyUsuario_(
      usuario
    );

  foto =
    String(
      foto || ''
    ).trim();

  try {

    const props =
      PropertiesService
        .getScriptProperties();

    if (foto) {
      props.setProperty(
        key,
        foto
      );
    } else {
      props.deleteProperty(
        key
      );
    }

  } catch (e) {}
}

function obtenerFotoUsuarioPersistente_(
  usuario,
  fotoHoja
) {

  fotoHoja =
    String(
      fotoHoja || ''
    ).trim();

  if (fotoHoja) {
    return fotoHoja;
  }

  try {

    return String(
      PropertiesService
        .getScriptProperties()
        .getProperty(
          fotoKeyUsuario_(
            usuario
          )
        ) ||
        ''
    ).trim();

  } catch (e) {

    return '';
  }
}

function actualizarSesionCacheSiCorresponde_(
  datos,
  perfil
) {

  const token =
    String(
      datos.token ||
      datos.sessionToken ||
      datos.sesion ||
      ''
    ).trim();

  if (!token) {
    return;
  }

  const sesionActual =
    obtenerSesion_(
      token
    );

  if (
    !sesionActual ||
    String(sesionActual.usuario || '').trim().toLowerCase() !==
      String(perfil.usuario || '').trim().toLowerCase()
  ) {
    return;
  }

  const sesionNueva =
    Object.assign(
      {},
      sesionActual,
      {
        usuario:
          perfil.usuario,
        nombre:
          perfil.nombre,
        rol:
          perfil.rol,
        peaje:
          perfil.peaje,
        estado:
          perfil.estado,
        email:
          perfil.email || '',
        telefono:
          perfil.telefono || '',
        cargo:
          perfil.cargo || '',
        foto:
          perfil.foto || ''
      }
    );

  CacheService
    .getScriptCache()
    .put(
      ZIMA.SESSION_PREFIX + token,
      JSON.stringify(sesionNueva),
      ZIMA.SESSION_SECONDS
    );
}

function obtenerPerfilUsuario_(params) {

  const contexto =
    obtenerContextoUsuario_(
      params
    );

  if (!contexto.ok) {
    return contexto;
  }

  const sesion =
    contexto.sesion;

  const usuarioHoja =
    buscarUsuario_(
      sesion.usuario
    );

  if (!usuarioHoja) {
    return {
      ok: false,
      error:
        'Usuario no encontrado.'
    };
  }

  return {
    ok: true,
    usuario:
      usuarioHoja.USUARIO ||
      sesion.usuario,
    nombre:
      usuarioHoja.NOMBRE ||
      sesion.nombre ||
      usuarioHoja.USUARIO ||
      '',
    rol:
      usuarioHoja.ROL ||
      sesion.rol ||
      '',
    peaje:
      usuarioHoja.PEAJE ||
      sesion.peaje ||
      '',
    estado:
      usuarioHoja.ESTADO ||
      sesion.estado ||
      '',
    email:
      usuarioHoja.EMAIL ||
      '',
    telefono:
      usuarioHoja.TELEFONO ||
      '',
    cargo:
      usuarioHoja.CARGO ||
      '',
    foto:
      obtenerFotoUsuarioPersistente_(
        usuarioHoja.USUARIO ||
        sesion.usuario,
        usuarioHoja.FOTO ||
        ''
      )
  };
}

function obtenerColumnaCambioContrasena_(sh) {
  const encabezados = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const indice = encabezados.map(function(valor) {
    return String(valor || '').trim();
  }).indexOf('FECHA_CAMBIO_CONTRASENA');
  if (indice < 0) throw new Error('No se encontró la fecha de cambio de contraseña.');
  return indice + 1;
}

function renovarContrasena_(datos) {
  const credentials=comprobarCredenciales_(datos.usuario,datos.passwordActual);
  if(!credentials.ok)throw Error(credentials.mensaje);
  const usuario = String(datos.usuario || '').trim().toLowerCase();
  const actual = String(datos.passwordActual || '');
  const nueva = String(datos.nuevaContrasena || '');
  if (!usuario || !actual) throw new Error('Ingrese usuario y contraseña actual.');
  if (nueva.trim().length < 12) throw new Error('La nueva contraseña debe tener al menos 12 caracteres.');
  if (nueva !== String(datos.confirmarContrasena || '')) throw new Error('Las contraseñas no coinciden.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = prepararHojaUsuarios_(getSpreadsheet_());
    const filas = sh.getDataRange().getValues();
    const columna = obtenerColumnaCambioContrasena_(sh);
    for (let i = 1; i < filas.length; i++) {
      if (String(filas[i][1] || '').trim().toLowerCase() !== usuario) continue;
      if (String(filas[i][6]).trim().toUpperCase() !== 'ACTIVO' || !verificarContrasena_(actual, String(filas[i][2] || ''))) {
        throw new Error('Usuario o contraseña actual incorrectos.');
      }
      if (verificarContrasena_(nueva, String(filas[i][2] || ''))) {
        throw new Error('La nueva contraseña debe ser diferente de la actual.');
      }
      sh.getRange(i + 1, 3).setValue(hashContrasena_(nueva));
      sh.getRange(i + 1, columna).setValue(new Date());
      SpreadsheetApp.flush();
      return { ok: true, mensaje: 'Contraseña guardada correctamente. Inicie sesión con la nueva contraseña.' };
    }
    throw new Error('Usuario o contraseña actual incorrectos.');
  } finally {
    lock.releaseLock();
  }
}

function listarUsuariosInterno_() {

  const ss =
    getSpreadsheet_();

  const sh =
    prepararHojaUsuarios_(ss);

  crearUsuariosIniciales_(ss);

  return obtenerUsuariosDesdeHoja_(sh)
    .map(function(u) {
      const copia = Object.assign({}, u);
      delete copia.CONTRASENA;
      copia.FOTO = obtenerFotoUsuarioPersistente_(u.USUARIO,u.FOTO);
      return copia;
    });
}

function doGet(e){const p=e&&e.parameter||{};try{const writes=['guardarmantenimiento','autorizarimpresioncertificado','guardarconfiguracionsistema','login','logout','crearusuario','actualizarusuario','guardarpeajes','gestionarpeaje','guardaraniversario','guardarpermisosedicionreportes','guardartarifafosevi','guardarvalordiario','guardarcertificadorecaudo','eliminarcertificadorecaudo','crearticket','actualizarticket','responderticket','actualizarperfil','soporte','reportarsoporte'];return jsonOutput_(writes.indexOf(String(p.action).toLowerCase())!==-1?{ok:false,error:'Esta operación requiere POST.'}:apiGet(p),p.callback)}catch(error){return jsonOutput_({ok:false,error:errorMessage_(error)},p.callback)}}

function doPost(e){try{return jsonOutput_(apiPost(parsePost_(e)))}catch(error){return jsonOutput_({ok:false,error:errorMessage_(error)})}}

function apiGet(data){
 data=data||{};const a=String(data.action||'sesion').toLowerCase();
 if(a==='estadomantenimiento')return consultarMantenimiento_(data);
 if(a==='configuracionmantenimiento')return configuracionMantenimiento_(data);
 const maintenanceBlock=bloqueoMantenimiento_(data,a);if(maintenanceBlock)return maintenanceBlock;
 if(a==='identidadsistema')return {ok:true,config:leerConfiguracionSistema_()};
 if(a==='configuracionsistema')return obtenerConfiguracionSistema_(data);
 if(a==='sesion')return obtenerSesionRespuesta_(data);
 if(a==='temaaniversario')return {ok:true,config:leerTemaAniversario_(),serverNow:Date.now()};
 if(a==='configuracionaniversario'){const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el gran administrador puede configurar la versión aniversario.'};return {ok:true,config:leerTemaAniversario_(),serverNow:Date.now()}}
 if(a==='notificaciones')return listarNotificaciones_(data);
 if(a==='consolidadocertificados')return consolidadoCertificados_(data);
 if(a==='usuarios')return listarUsuariosAutorizados_(data);
 if(a==='catalogopeajes')return consultarGestionPeajes_(data);
 if(a==='peajes')return listarCatalogoPeajesAutorizado_(data);
 if(a==='configuracionedicionreportes')return obtenerConfiguracionEdicionReportes_(data);
 if(a==='tarifasfosevi')return listarTarifasFosevi_(data);
 if(a==='valoresdiarios')return listarValoresDiarios_(data);
 if(a==='auditoriavalores')return listarAuditoriaValores_(data);
 if(a==='totalesinformes')return totalesInformes_(data);
 if(a==='informesdiarios')return listarInformesDiarios_(data);
 if(a==='detalleinforme')return obtenerDetalleInforme_(data);
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(a==='certificadosrecaudo')return listarCertificadosRecaudo_(data,c);
 if(a==='perfil')return obtenerPerfilUsuario_(data);
 if(a==='tickets'&&tienePermiso_(c.sesion,'soporte'))return listarTickets_(data);
 if(a==='auditoria'&&esGranAdministrador_(c.sesion))return listarAuditoria_(data);
 return {ok:false,error:'Acción no disponible en Certificados.'};
}

function obtenerSesionRespuesta_(data){const c=obtenerContextoUsuario_(data);return c.ok?Object.assign({ok:true},c.sesion):c}

function leerTemaAniversario_(){
 const defaults={enabled:true,startDate:'2026-12-20',endDate:''};
 try{const raw=PropertiesService.getScriptProperties().getProperty('ZIMA_ANNIVERSARY_THEME');return raw?JSON.parse(raw):defaults}catch(e){return defaults}
}
function guardarTemaAniversario_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el gran administrador puede configurar la versión aniversario.'};
 function validDate(value){const d=new Date(value+'T00:00:00-05:00');return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!isNaN(d.getTime())&&d.toISOString().slice(0,10)===value}
 const start=String(data.startDate||''),end=String(data.endDate||'');
 if(typeof data.enabled!=='boolean'||!validDate(start)||start<'2026-12-20'||end&&(!validDate(end)||end<=start))return {ok:false,error:'Revisa las fechas: inicio desde el 20 de diciembre de 2026 y fin posterior al inicio.'};
 const config={enabled:data.enabled,startDate:start,endDate:end},lock=LockService.getScriptLock();lock.waitLock(15000);
 try{PropertiesService.getScriptProperties().setProperty('ZIMA_ANNIVERSARY_THEME',JSON.stringify(config));registrarAuditoria_('ANNIVERSARY_THEME',{usuario:c.sesion.usuario},'Versión aniversario '+(config.enabled?'habilitada':'desactivada')+' desde '+start+(end?' hasta '+end:'. Sin fecha de fin.'));return {ok:true,config:config,serverNow:Date.now(),mensaje:'Configuración de aniversario guardada.'}}finally{lock.releaseLock()}
}

function consolidadoCertificados_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 const periodos=leerConfiguracionEdicionReportes_();
 if(['dia','mes','anio'].indexOf(data.periodo)===-1||periodos.indexOf(data.periodo)===-1||!tienePermiso_(c.sesion,'reportes'))return {ok:false,error:'Este periodo no está habilitado para tu cuenta.'};
 const result=listarCertificadosRecaudo_(data,c);
 return result.ok?Object.assign({},c.sesion,result):result;
}

function apiPost(data){
 data=data||{};const a=String(data.action||'').toLowerCase();
 if(a==='guardarmantenimiento')return guardarMantenimiento_(data);
 const maintenanceBlock=bloqueoMantenimiento_(data,a);if(maintenanceBlock)return maintenanceBlock;
 if(a==='autorizarimpresioncertificado')return autorizarImpresionCertificado_(data);
 if(a==='guardarconfiguracionsistema')return guardarConfiguracionSistema_(data);
 if(a==='login')return autenticarUsuario(data.usuario,data.password,data.portal);
 if(a==='logout')return cerrarSesion_(data.token||data.sessionToken||data.sesion);
 if(a==='renovarcontrasena')return renovarContrasena_(data);
 if(a==='guardaraniversario')return guardarTemaAniversario_(data);
 if(['crearusuario','actualizarusuario'].indexOf(a)!==-1)return gestionarAccesos_(a,data);
 if(a==='gestionarpeaje')return gestionarPeaje_(data);
 if(a==='guardarpeajes')return guardarCatalogoPeajes_(data);
 if(a==='guardarpermisosedicionreportes')return guardarConfiguracionEdicionReportes_(data);
 if(a==='guardartarifafosevi')return guardarTarifaFosevi_(data);
 if(a==='guardarvalordiario')return guardarValorDiario_(data);
 if(a==='descargarinforme')return descargarOriginalInforme_(data);
 if(a==='guardarinforme')return guardarInformeDiario_(data);
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(a==='guardarcertificadorecaudo'&&tienePermiso_(c.sesion,'certificados'))return guardarCertificadoRecaudo_(data);
 if(a==='anularcertificadorecaudo'&&tienePermiso_(c.sesion,'certificados'))return anularCertificadoRecaudo_(data);
 if(a==='eliminarcertificadorecaudo')return eliminarCertificadoRecaudo_(data);
 if(a==='actualizarperfil')return actualizarPerfilPropio_(data);
 if(tienePermiso_(c.sesion,'soporte')){
  if(a==='crearticket')return crearTicket_(data);
  if(a==='responderticket'||a==='actualizarticket')return actualizarTicket_(data);
  if(a==='soporte'||a==='reportarsoporte')return registrarSoporte_(data);
 }
 return {ok:false,error:'Acción no disponible o sin permiso en Certificados.'};
}

function puedeCertificarRecaudo_(s){return tienePermiso_(s,'certificados')}

function getCertificadosRecaudoSheet_() {
  const ss = getSpreadsheet_();
  return prepararHojaCertificadosRecaudo_(ss);
}

function leerCertificadosRecaudo_() {
  const sh = getSpreadsheet_().getSheetByName(ZIMA.SHEET_CERTIFICADOS_RECAUDO);
  if(!sh)return [];
  if (sh.getLastRow() < 2) return [];
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(value) { return String(value || '').trim(); });
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
  return rows.map(function(row, index) {
    const item = {rowNumber:index + 2};
    headers.forEach(function(header, index) { item[header] = row[index]; });
    return item;
  }).filter(function(item) { return String(item.ID || '').trim(); });
}

function listarCertificadosRecaudo_(params,contextoVerificado) {
  const ctx = contextoVerificado || obtenerContextoUsuario_(params || {});
  if (!ctx.ok) return ctx;
  if (!["panel","historial","certificados","reportes"].some(function(p){return tienePermiso_(ctx.sesion,p)})) return {ok:false,error:'Este espacio está disponible solo para usuarios con acceso a reportes o certificados.'};
  const registrosIpRev = [];
  const permitidos=peajesPermitidosUsuario_(ctx.sesion);
  const rows = leerCertificadosRecaudo_().filter(function(item){return peajesCertificado_(item.PEAJE).every(function(p){return permitidos.indexOf(p)!==-1})}).map(function(item) {
    let detalle = [];
    try { detalle = JSON.parse(String(item.DETALLE_JSON || '[]')); } catch (e) {}
    const fechaRecaudo = normalizeDateString_(item.FECHA_RECAUDO) || (/^\d{4}-\d{2}-\d{2}$/.test(String(item.PERIODO || '')) ? String(item.PERIODO) : '');
    const fechaDesde = normalizeDateString_(item.FECHA_DESDE) || fechaRecaudo;
    const fechaHasta = normalizeDateString_(item.FECHA_HASTA) || fechaRecaudo;
    const totalIpRevCertificado = item.TOTAL_IPREV_TRANSBANK === '' || item.TOTAL_IPREV_TRANSBANK == null
      ? detalle.reduce(function(total, row) { return total + number_(row.totalIpRev == null ? row.ipRev : row.totalIpRev); }, 0)
      : number_(item.TOTAL_IPREV_TRANSBANK);
    const totalEntregadoCertificado = detalle.length
      ? detalle.reduce(function(total, row) { return total + number_(row.totalEntregado == null ? row.totalRecaudo : row.totalEntregado); }, 0)
      : number_(item.TOTAL_RECAUDO_TRANSBANK);
    const totalRecaudoCertificado = detalle.length
      ? totalEntregadoCertificado + totalIpRevCertificado
      : number_(item.TOTAL_RECAUDO_TRANSBANK);
    const totalCertificado = item.VALOR_NETO_TRANSBANK === '' || item.VALOR_NETO_TRANSBANK == null
      ? (detalle.length ? totalEntregadoCertificado + totalIpRevCertificado : totalRecaudoCertificado)
      : number_(item.VALOR_NETO_TRANSBANK);
    const ipRevPorDia = {};
    registrosIpRev.forEach(function(registro) {
      const fecha = normalizeDateString_(registro.FECHA);
      if (fecha >= fechaDesde && fecha <= fechaHasta && peajesCertificado_(item.PEAJE).indexOf(normalizarPeaje_(registro.PEAJE)) !== -1 && !ipRevPorDia[fecha+'|'+normalizarPeaje_(registro.PEAJE)]) ipRevPorDia[fecha+'|'+normalizarPeaje_(registro.PEAJE)] = registro;
    });
    const registrosDelPeaje = Object.keys(ipRevPorDia).map(function(fecha) { return ipRevPorDia[fecha]; });
    const totalIpRevPeaje = registrosDelPeaje.length
      ? registrosDelPeaje.reduce(function(total, registro) { return total + number_(registro.TOTAL_IPREV); }, 0)
      : null;
    const diferenciaIpRev = totalIpRevPeaje == null ? null : totalIpRevCertificado - totalIpRevPeaje;
    const aprobado = String(item.ESTADO || '').toUpperCase() === 'APROBADO';
    const estadoIpRev = totalIpRevPeaje == null ? 'SIN REGISTRO IPREV' : (diferenciaIpRev === 0 ? (aprobado ? 'APROBADO · COINCIDE' : 'COINCIDE') : 'CON DIFERENCIA');
    return {
      id:String(item.ID || ''), periodo:String(item.PERIODO || ''), fechaDesde:fechaDesde, fechaHasta:fechaHasta, fechaRecaudo:fechaRecaudo, fechaAbono:normalizeDateString_(item.FECHA_ABONO), peaje:String(item.PEAJE || ''),
      cuentaAhorro:String(item.CUENTA_AHORRO || ''), referencia:String(item.REFERENCIA_TRANSBANK || ''),
      observacion:String(item.OBSERVACION || ''), detalle:detalle,
      totalPlanillas:number_(item.TOTAL_PLANILLAS), estado:String(item.ESTADO || ''),
      totalEntregadoTransbank:totalEntregadoCertificado,
      totalRecaudoTransbank:totalRecaudoCertificado,
      totalIpRevTransbank:totalIpRevCertificado,
      valorNetoTransbank:totalCertificado,
      totalIpRevPeaje:totalIpRevPeaje,
      diasIpRev:registrosDelPeaje.length,
      diferenciaIpRev:diferenciaIpRev,
      estadoIpRev:estadoIpRev,
      creadoPor:String(item.CREADO_POR || ''), creadoPorNombre:String(item.CREADO_POR_NOMBRE || ''),
      creadoEn:item.CREADO_EN instanceof Date ? item.CREADO_EN.toISOString() : String(item.CREADO_EN || ''),
      anuladoPor:String(item.ANULADO_POR || ''), anuladoEn:item.ANULADO_EN instanceof Date ? item.ANULADO_EN.toISOString() : String(item.ANULADO_EN || ''), motivoAnulacion:String(item.MOTIVO_ANULACION || '')
    };
  }).sort(function(a, b) { return String(b.creadoEn).localeCompare(String(a.creadoEn)); });
  return {ok:true,rows:rows,usuario:ctx.sesion.usuario,nombre:ctx.sesion.nombre,rol:ctx.sesion.rol,peaje:ctx.sesion.peaje};
}

function nombrePeajeCanonico_(value) {
  const key = normalizarPeaje_(value);
  return {FRAGUA:'Fragua',ZARAGOZA:'Zaragoza','SANTA ISABEL':'Santa Isabel'}[key] || String(value || '').trim();
}

function peajesPermitidosUsuario_(u){if(esGranAdministrador_(u))return leerCatalogoPeajes_().map(function(p){return normalizarPeaje_(p.nombre)});let raw=u.PEAJES_CERTIFICADOS||u.peajesCertificados||[];if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch(e){raw=[]}}if(Array.isArray(raw)&&raw.length)return raw.map(normalizarPeaje_);const office=String(u.PEAJE||u.peaje||'').trim();if(office&&office.toUpperCase()!=='TODOS')return peajesCertificado_(office);return leerCatalogoPeajes_().map(function(p){return normalizarPeaje_(p.nombre)})}
function buscarConfigPeaje_(value){const key=normalizarPeaje_(value);return leerCatalogoPeajes_().find(function(p){return normalizarPeaje_(p.nombre)===key})||null}

function prepararDetalleCertificadoManual_(data) {
  const peajes = peajesCertificado_(data.peaje);
  const catalogo=leerCatalogoPeajes_();
  if (!peajes.length || peajes.some(function(p,i) { return !catalogo.some(function(c){return normalizarPeaje_(c.nombre)===p}) || peajes.indexOf(p) !== i; })) return {ok:false,error:'Seleccione peajes activos de la configuración.'};
  const dias = (Date.parse(data.fechaHasta+'T00:00:00Z') - Date.parse(data.fechaDesde+'T00:00:00Z')) / 86400000;
  if (!Number.isInteger(dias) || dias < 0 || dias > 2) return {ok:false,error:'Seleccione un período de hasta tres días.'};
  let entries = data.detalleCorregido;
  if (typeof entries === 'string') { try { entries = JSON.parse(entries); } catch(e) { entries = null; } }
  if (!Array.isArray(entries) || entries.length !== (dias+1)*peajes.length) return {ok:false,error:'Complete una fila por día y peaje seleccionado.'};
  const keys = {}, detalle = [];
  for (let i=0;i<entries.length;i++) {
    const row = entries[i], peaje = normalizarPeaje_(row.peaje), fecha = String(row.fechaRecaudo || ''), abono = String(row.fechaAbono || '');
    const key = peaje+'|'+fecha;
    function fechaValida(f) { const d = new Date(f+'T00:00:00Z'); return /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(d.getTime()) && d.toISOString().slice(0,10) === f; }
    if (peajes.indexOf(peaje) === -1 || keys[key] || !fechaValida(fecha) || fecha < data.fechaDesde || fecha > data.fechaHasta || !fechaValida(abono)) return {ok:false,error:'Revise fechas, peajes y filas duplicadas.'};
    const valores = [row.totalEntregado,row.totalIpRev];
    if (valores.some(function(v) { return v === null || v === '' || v === undefined || !['string','number'].includes(typeof v) || String(v).trim() === '' || !Number.isSafeInteger(Number(v)) || Number(v) < 0; })) return {ok:false,error:'Digite entregado y FOSEVI en pesos enteros, iguales o mayores que cero.'};
    const entregado = Number(row.totalEntregado), fosevi = Number(row.totalIpRev);
    if (!Number.isSafeInteger(entregado+fosevi)) return {ok:false,error:'El total supera el máximo permitido.'};
    keys[key] = true;
    const cfg=buscarConfigPeaje_(peaje);detalle.push({peaje:cfg.nombre,concesion:cfg.concesion,nitConcesion:cfg.nit,fechaRecaudo:fecha,fechaAbono:abono,cuentaAhorro:cfg.cuentaAhorro,totalEntregado:entregado,totalIpRev:fosevi,totalRecaudo:entregado+fosevi,valorTotal:entregado+fosevi,origen:'MANUAL'});
  }
  if (!Number.isSafeInteger(detalle.reduce(function(s,d){return s+d.valorTotal;},0))) return {ok:false,error:'El total supera el máximo permitido.'};
  return {ok:true,detalle:detalle};
}

function anularCertificadoRecaudo_(data) {
  const ctx=obtenerContextoUsuario_(data||{});
  if(!ctx.ok)return ctx;
  if(!tienePermiso_(ctx.sesion,'certificados'))return {ok:false,error:'No tienes permiso para anular certificados.'};
  const id=String(data.certificadoId||data.id||'').trim();
  if(!id)return {ok:false,error:'No se indicó el certificado que deseas anular.'};
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    const sh=getCertificadosRecaudoSheet_(),headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(v){return String(v||'').trim();});
    const idCol=headers.indexOf('ID')+1,stateCol=headers.indexOf('ESTADO')+1;
    if(!idCol||!stateCol)return {ok:false,error:'La hoja de certificados no tiene las columnas requeridas.'};
    const dataRows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,sh.getLastColumn()).getValues():[];
    const index=dataRows.findIndex(function(row){return String(row[idCol-1]||'').trim()===id;});
    if(index<0)return {ok:false,error:'No se encontró el certificado.'};
    const row=dataRows[index],rowNumber=index+2;
    if(String(row[stateCol-1]||'').toUpperCase()!=='APROBADO')return {ok:false,error:'Solo se pueden anular certificados aprobados.'};
    const peajes=peajesCertificado_(row[headers.indexOf('PEAJE')]);
    if(peajes.some(function(p){return peajesPermitidosUsuario_(ctx.sesion).indexOf(p)===-1;}))return {ok:false,error:'No tienes acceso a uno de los peajes de este certificado.'};
    sh.getRange(rowNumber,stateCol).setValue('ANULADO');
    const anuladaPor=headers.indexOf('ANULADO_POR')+1,anuladaEn=headers.indexOf('ANULADO_EN')+1,motivoCol=headers.indexOf('MOTIVO_ANULACION')+1;
    if(anuladaPor)sh.getRange(rowNumber,anuladaPor).setValue(ctx.sesion.usuario);
    if(anuladaEn)sh.getRange(rowNumber,anuladaEn).setValue(new Date());
    if(motivoCol)sh.getRange(rowNumber,motivoCol).setValue(String(data.motivo||'').trim().slice(0,500));
    registrarAuditoria_('CERTIFICADO_RECAUDO_ANULADO',{id:id,peaje:String(row[headers.indexOf('PEAJE')]||''),usuario:ctx.sesion.usuario},'Certificado '+id+' anulado. '+String(data.motivo||'').trim());
    return {ok:true,id:id,estado:'ANULADO'};
  }finally{lock.releaseLock();}
}

function eliminarCertificadoRecaudo_(data) {
  const ctx=obtenerContextoUsuario_(data||{});
  if(!ctx.ok)return ctx;
  if(!esGranAdministrador_(ctx.sesion))return {ok:false,error:'Solo el Gran Administrador puede eliminar certificados definitivamente.'};
  const id=String(data.certificadoId||data.id||'').trim();
  if(!id)return {ok:false,error:'No se indicó el certificado que deseas eliminar.'};
  const lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    const sh=getCertificadosRecaudoSheet_(),headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(v){return String(v||'').trim();}),idIndex=headers.indexOf('ID');
    if(idIndex<0)return {ok:false,error:'La hoja de certificados no tiene la columna ID.'};
    const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,sh.getLastColumn()).getValues():[],index=rows.findIndex(function(row){return String(row[idIndex]||'').trim()===id;});
    if(index<0)return {ok:false,error:'No se encontró el certificado. Actualiza el historial.'};
    const row=rows[index],peaje=String(row[headers.indexOf('PEAJE')]||''),rowNumber=index+2;
    sh.deleteRow(rowNumber);
    if(sh.getLastRow()<=1)PropertiesService.getScriptProperties().setProperty('CERTIFICADO_RECAUDO_CONSECUTIVO','0');
    registrarAuditoria_('CERTIFICADO_RECAUDO_ELIMINADO',{id:id,peaje:peaje,usuario:ctx.sesion.usuario},'El Gran Administrador eliminó definitivamente el certificado '+id+'.');
    return {ok:true,id:id,eliminado:true,mensaje:'Certificado '+id+' eliminado definitivamente.'};
  }finally{lock.releaseLock();}
}

function guardarCertificadoRecaudo_(data) {
  data = data || {};
  const ctx = obtenerContextoUsuario_(data);
  if (!ctx.ok) return ctx;
  const sesion = ctx.sesion;
  if (!puedeCertificarRecaudo_(sesion)) return {ok:false,error:'Este espacio está disponible solo para Jefe de Recaudo, Administración central y Soporte.'};

  const fechaDesde = String(data.fechaDesde || '').trim();
  const fechaHasta = String(data.fechaHasta || '').trim();
  const peajeSolicitado = String(data.peaje || '').trim();
  function fechaValida(fecha) { const d = new Date(fecha + 'T00:00:00Z'); return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !isNaN(d.getTime()) && d.toISOString().slice(0,10) === fecha; }
  if (!fechaValida(fechaDesde) || !fechaValida(fechaHasta) || fechaDesde > fechaHasta) return {ok:false,error:'Seleccione un intervalo de fechas válido.'};
  if ((new Date(fechaHasta + 'T00:00:00Z') - new Date(fechaDesde + 'T00:00:00Z')) / 86400000 > 2) return {ok:false,error:'Cada certificación puede cubrir máximo tres días consecutivos. Divida el intervalo.'};
  if (!peajeSolicitado) return {ok:false,error:'Seleccione un peaje.'};
  const seleccion=peajesCertificado_(peajeSolicitado),permitidos=peajesPermitidosUsuario_(sesion);
  if(seleccion.some(function(p){return permitidos.indexOf(p)===-1}))return {ok:false,error:'Tu cuenta no tiene asignado uno de los peajes seleccionados.'};

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getCertificadosRecaudoSheet_();
    const manual = prepararDetalleCertificadoManual_(data);
    if (!manual.ok) return manual;
    const fila = {detalleDiario:manual.detalle,cantidadPlanillas:0};
    const certificadoId = String(data.certificadoId || '').trim();
    const certificadosExistentes = leerCertificadosRecaudo_();
    const certificadoEditar = certificadoId ? certificadosExistentes.find(function(cert) { return String(cert.ID || '') === certificadoId; }) : null;
    if (certificadoId && !certificadoEditar) return {ok:false,error:'No se encontró el certificado que desea corregir.'};
    if (certificadoEditar && String(certificadoEditar.ESTADO || '').toUpperCase() !== 'APROBADO') return {ok:false,error:'Un certificado anulado no se puede editar ni volver a activar.'};
    if (fila.aprobado && (!certificadoEditar || String(certificadoEditar.ESTADO || '').toUpperCase() !== 'APROBADO')) return {ok:false,error:'Este intervalo ya tiene una certificación aprobada. Use Editar desde el historial para corregirla.'};
    if (certificadoEditar && (normalizeDateString_(certificadoEditar.FECHA_DESDE) !== fechaDesde || normalizeDateString_(certificadoEditar.FECHA_HASTA) !== fechaHasta || normalizarPeaje_(certificadoEditar.PEAJE) !== normalizarPeaje_(peajeSolicitado))) return {ok:false,error:'El certificado seleccionado no corresponde al peaje y las fechas consultadas.'};
    const cuentaAhorro = [...new Set(manual.detalle.map(function(d){return d.cuentaAhorro}))].join(' / ');
    const solapado = certificadosExistentes.some(function(cert) {
      const inicio = normalizeDateString_(cert.FECHA_DESDE), fin = normalizeDateString_(cert.FECHA_HASTA);
      return String(cert.ID || '') !== certificadoId && String(cert.ESTADO || '').toUpperCase() === 'APROBADO' && peajesCertificado_(cert.PEAJE).some(function(p) {return peajesCertificado_(peajeSolicitado).indexOf(p) !== -1;}) && inicio && fin && fechaDesde <= fin && fechaHasta >= inicio;
    });
    if (solapado) return {ok:false,error:'El intervalo se cruza con días de otra certificación ya aprobada para este peaje.'};
    const detalle = fila.detalleDiario;
    const totalEntregado = detalle.reduce(function(total, dia) { return total + number_(dia.totalEntregado == null ? dia.totalRecaudo : dia.totalEntregado); }, 0);
    const totalIpRev = detalle.reduce(function(total, dia) { return total + number_(dia.totalIpRev); }, 0);
    const totalRecaudo = totalEntregado + totalIpRev;
    const totalNeto = totalRecaudo;
    detalle.forEach(function(dia) {
      dia.totalRecaudo = number_(dia.totalEntregado == null ? dia.totalRecaudo : dia.totalEntregado) + number_(dia.totalIpRev);
      dia.valorTotal = dia.totalRecaudo;
      dia.valorRecaudoCertificado = dia.totalRecaudo;
    });
    detalle.forEach(function(dia) { const cfg=buscarConfigPeaje_(dia.peaje);if(cfg){dia.cuentaAhorro=cfg.cuentaAhorro;dia.concesion=cfg.concesion;dia.nitConcesion=cfg.nit;} });
    const fechaAbono = detalle.length ? detalle[0].fechaAbono : '';
    const id = certificadoEditar ? String(certificadoEditar.ID) : siguienteConsecutivoRecaudo_(certificadosExistentes);
    const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(value) { return String(value || '').trim(); });
    const item = {
      ID:id, PERIODO:fechaDesde + ' / ' + fechaHasta, FECHA_DESDE:fechaDesde, FECHA_HASTA:fechaHasta, FECHA_RECAUDO:'', FECHA_ABONO:fechaAbono, PEAJE:peajeSolicitado.split(' + ').map(nombrePeajeCanonico_).join(' + '), CUENTA_AHORRO:cuentaAhorro,
      REFERENCIA_TRANSBANK:'', OBSERVACION:'',
      DETALLE_JSON:JSON.stringify(detalle), TOTAL_PLANILLAS:fila.cantidadPlanillas,
      TOTAL_RECAUDO_TRANSBANK:totalRecaudo, TOTAL_IPREV_TRANSBANK:totalIpRev,
      VALOR_NETO_TRANSBANK:totalNeto, ESTADO_IPREV:'APROBADO',
      ESTADO:'APROBADO', APROBADO_POR:sesion.usuario,
      APROBADO_POR_NOMBRE:sesion.nombre || sesion.usuario, APROBADO_EN:new Date(),
      CREADO_POR:certificadoEditar ? certificadoEditar.CREADO_POR : sesion.usuario,
      CREADO_POR_NOMBRE:certificadoEditar ? certificadoEditar.CREADO_POR_NOMBRE : (sesion.nombre || sesion.usuario),
      CREADO_EN:certificadoEditar ? certificadoEditar.CREADO_EN : new Date()
    };
    const safe = function(value) { const text = String(value == null ? '' : value); return /^[=+@-]/.test(text) ? "'" + text : text; };
    const numeric = ['TOTAL_PLANILLAS','TOTAL_RECAUDO_TRANSBANK','TOTAL_IPREV_TRANSBANK','VALOR_NETO_TRANSBANK'];
    const dates = ['CREADO_EN','APROBADO_EN'];
    const valoresFila = headers.map(function(header) { return numeric.indexOf(header) !== -1 || dates.indexOf(header) !== -1 ? (item[header] == null ? '' : item[header]) : safe(item[header]); });
    if (certificadoEditar) sh.getRange(certificadoEditar.rowNumber, 1, 1, valoresFila.length).setValues([valoresFila]);
    else sh.appendRow(valoresFila);
    registrarAuditoria_(certificadoEditar ? 'CERTIFICADO_RECAUDO_CORREGIDO' : 'CERTIFICADO_RECAUDO', {id:id,peaje:peajeSolicitado,usuario:sesion.usuario}, (certificadoEditar ? 'Certificado corregido' : 'Certificación') + ' del ' + fechaDesde + ' al ' + fechaHasta + ' guardado con importes ingresados manualmente.');
    return {ok:true,id:id,actualizado:!!certificadoEditar,estado:item.ESTADO,estadoIpRev:'APROBADO',fechaDesde:fechaDesde,fechaHasta:fechaHasta,fechaAbono:fechaAbono,totalPlanillas:fila.cantidadPlanillas,totalEntregado:totalEntregado,totalRecaudo:totalRecaudo,totalIpRev:totalIpRev,totalIpRevPeaje:null,diferenciaIpRev:null,totalNeto:totalNeto,detalle:detalle,aprobadoPorNombre:item.APROBADO_POR_NOMBRE};
  } finally {
    lock.releaseLock();
  }
}

function esUsuarioSoporte_(sesion) {
  return String(sesion && (sesion.rol || sesion.ROL) || '').trim().toUpperCase() === 'SOPORTE';
}

function leerCatalogoPeajes_(){
 const ss=getSpreadsheet_();let sh=ss.getSheetByName(ZIMA.SHEET_CONFIG);if(!sh)return [{nombre:'Fragua',concesion:'AUTOPISTA DEL NORDESTE S.A.S.',nit:'900793991-0',cuentaAhorro:ZIMA.CUENTA_AHORRO_NORDESTE,activo:true},{nombre:'Zaragoza',concesion:'AUTOPISTA DEL NORDESTE S.A.S.',nit:'900793991-0',cuentaAhorro:ZIMA.CUENTA_AHORRO_NORDESTE,activo:true}];
 const values=sh.getLastRow()?sh.getRange(1,1,sh.getLastRow(),2).getValues():[];const row=values.find(function(r){return String(r[0]||'').trim()==='CERTIFICADOS_PEAJES'});if(!row||!row[1])return [{nombre:'Fragua',concesion:'AUTOPISTA DEL NORDESTE S.A.S.',nit:'900793991-0',cuentaAhorro:ZIMA.CUENTA_AHORRO_NORDESTE,activo:true},{nombre:'Zaragoza',concesion:'AUTOPISTA DEL NORDESTE S.A.S.',nit:'900793991-0',cuentaAhorro:ZIMA.CUENTA_AHORRO_NORDESTE,activo:true}];
 try{const list=JSON.parse(String(row[1]));return Array.isArray(list)?list.filter(function(p){return p&&p.nombre&&p.activo!==false}):[]}catch(e){return []}
}
function listarCatalogoPeajesAutorizado_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(tienePermiso_(c.sesion,'reportes')||tienePermiso_(c.sesion,'ingresoTransbank'))return {ok:true,peajes:leerCatalogoPeajes_()};
 if(!tienePermiso_(c.sesion,'certificados'))return {ok:false,error:'No tienes permiso para consultar los peajes.'};
 const allowed=peajesPermitidosUsuario_(c.sesion);return {ok:true,peajes:leerCatalogoPeajes_().filter(function(p){return allowed.indexOf(normalizarPeaje_(p.nombre))!==-1})};
}
function guardarCatalogoPeajes_(data,delegado){const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!esGranAdministrador_(c.sesion)&&delegado!==true)return {ok:false,error:'Solo el gran administrador puede configurar peajes.'};let list=data.peajes;if(typeof list==='string'){try{list=JSON.parse(list)}catch(e){return {ok:false,error:'La lista de peajes no es válida.'}}}if(!Array.isArray(list)||!list.length||list.length>50)return {ok:false,error:'Agrega entre uno y 50 peajes.'};const seen={};const clean=[];for(const p of list){const nombre=String(p.nombre||'').trim().replace(/\s+/g,' '),key=normalizarPeaje_(nombre);if(!nombre||nombre.length>80||seen[key])return {ok:false,error:'Cada peaje debe tener un nombre único de hasta 80 caracteres.'};seen[key]=true;const concesion=String(p.concesion||'').trim(),nit=String(p.nit||'').trim(),cuentaAhorro=String(p.cuentaAhorro||'').replace(/\s/g,'');if(!concesion||concesion.length>120||!/^\d{6,20}$/.test(cuentaAhorro)||nit&&!/^[0-9.-]{5,20}$/.test(nit))return {ok:false,error:'Completa concesión y cuenta (6 a 20 dígitos); revisa el NIT.'};clean.push({nombre:nombre,concesion:concesion,nit:nit,cuentaAhorro:cuentaAhorro,activo:true})}const ss=getSpreadsheet_();let sh=ss.getSheetByName(ZIMA.SHEET_CONFIG);if(!sh)sh=ss.insertSheet(ZIMA.SHEET_CONFIG);if(!sh.getLastRow())sh.getRange(1,1,1,2).setValues([['PARAMETRO','VALOR']]);const values=sh.getRange(1,1,sh.getLastRow(),Math.max(2,sh.getLastColumn())).getValues(),index=values.findIndex(function(r){return String(r[0]||'').trim()==='CERTIFICADOS_PEAJES'});if(index<0)sh.appendRow(['CERTIFICADOS_PEAJES',JSON.stringify(clean)]);else sh.getRange(index+1,2).setValue(JSON.stringify(clean));registrarAuditoria_('PEAJES_CONFIG',{usuario:c.sesion.usuario},'Configuracion de peajes actualizada.');return {ok:true,peajes:clean,mensaje:'Configuración de peajes guardada.'}}

function puedeGestionarSoporte_(s){return tienePermiso_(s,'soporte')&&(esGranAdministrador_(s)||esUsuarioSoporte_(s))}

function listarUsuariosAutorizados_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el gran administrador puede gestionar usuarios.'};
 return {ok:true,peajes:leerCatalogoPeajes_(),usuarios:listarUsuariosInterno_().map(function(u){u.permisos=permisosCertificados_(u);u.permisosEdicionReportes=permisosEdicionReportes_(u);u.peajesCertificados=peajesPermitidosUsuario_(u);u.habilitado=cuentaHabilitada_(u);u.granAdmin=esGranAdministrador_(u);return u})};
}

function gestionarAccesos_(action,data){
 data=data||{};const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el gran administrador puede gestionar usuarios y permisos.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const sh=prepararHojaUsuarios_(getSpreadsheet_()),rows=sh.getDataRange().getValues(),headers=rows[0].map(function(h){return String(h||'').trim()});
  const index=rows.findIndex(function(r,i){return i>0&&String(r[headers.indexOf('USUARIO')]).trim().toLowerCase()===String(data.usuario||'').trim().toLowerCase()});
  const previous=index<0?null:buscarUsuario_(data.usuario);
  if(previous&&esGranAdministrador_(previous))return {ok:false,error:'La cuenta del gran administrador mantiene todos sus accesos y no puede deshabilitarse desde esta pantalla.'};
  if(action!=='crearusuario'&&index<0)return {ok:false,error:'Usuario no encontrado.'};
  if(action==='crearusuario'&&index>=0)return {ok:false,error:'Ese usuario ya existe.'};
  const role=String(data.rol||previous&&previous.ROL||'JEFE').toUpperCase();
  if(['JEFE','COORDINADOR_RECAUDO','GRAN_ADMIN','SOPORTE'].indexOf(role)<0)return {ok:false,error:'Seleccione un perfil válido: Jefe de Recaudo, Coordinador de Recaudo, Gran Administrador o Soporte.'};
  let p=data.permisos;if(typeof p==='string'){try{p=JSON.parse(p)}catch(e){return {ok:false,error:'Permisos no válidos.'}}}
  if(!Array.isArray(p)||p.some(function(k){return ['panel','certificados','informesAuto','historial','soporte','peajesCrear','peajesEditar','peajesEliminar','tarifasFosevi','ingresoTransbank','auditoriaValores'].indexOf(k)<0}))return {ok:false,error:'Seleccione permisos válidos.'};
  if(p.includes('informesAuto')&&!p.includes('certificados'))return {ok:false,error:'Activa también Generar y corregir certificados.'};
  const enabled=role==='GRAN_ADMIN'||data.habilitado===true||data.habilitado==='true';
  let peajesPermitidos=data.peajesCertificados;if(typeof peajesPermitidos==='string'){try{peajesPermitidos=JSON.parse(peajesPermitidos)}catch(e){peajesPermitidos=[]}}if(!Array.isArray(peajesPermitidos))return {ok:false,error:'Seleccione los peajes autorizados.'};const catalogo=leerCatalogoPeajes_(),keysPeajes=catalogo.map(function(x){return normalizarPeaje_(x.nombre)});if(peajesPermitidos.some(function(x){return keysPeajes.indexOf(normalizarPeaje_(x))===-1}))return {ok:false,error:'Seleccione peajes activos de la configuración.'};
  if(role!=='GRAN_ADMIN'&&enabled&&!p.length)return {ok:false,error:'Seleccione al menos un acceso para habilitar la cuenta.'};
  const name=String(data.nombre||'').trim(),password=String(data.password||'');
  if(!name||!String(data.usuario||'').trim())return {ok:false,error:'Complete usuario y nombre.'};
  if((!previous||password)&&password.length<12)return {ok:false,error:'La contraseña debe tener al menos 12 caracteres.'};
  if(role!=='GRAN_ADMIN'&&enabled&&p.indexOf('certificados')!==-1&&!peajesPermitidos.length)return {ok:false,error:'Asigna al menos un peaje a quien puede generar certificados.'};
  const item=Object.assign({},previous||{ID:Utilities.getUuid(),USUARIO:String(data.usuario).trim(),FECHA_CREACION:new Date(),PEAJE:'TODOS',ESTADO:'ACTIVO'},
   {NOMBRE:name,ROL:role,ESTADO:enabled?'ACTIVO':(previous&&previous.ESTADO||'ACTIVO'),HABILITADO_CERTIFICADOS:enabled?'SI':'NO',PERMISOS_CERTIFICADOS:JSON.stringify(p),PEAJES_CERTIFICADOS:JSON.stringify(peajesPermitidos)});
  if(password){item.CONTRASENA=hashContrasena_(password);item.FECHA_CAMBIO_CONTRASENA=new Date()}
  const values=headers.map(function(k){const v=item[k]==null?'':item[k];return typeof v==='string'&&/^[=+@-]/.test(v)?"'"+v:v});
  if(previous)sh.getRange(index+1,1,1,headers.length).setValues([values]);else sh.appendRow(values);
  SpreadsheetApp.flush();
  const confirmado=buscarUsuario_(item.USUARIO);
  if(!confirmado||String(confirmado.HABILITADO_CERTIFICADOS)!==item.HABILITADO_CERTIFICADOS||String(confirmado.PERMISOS_CERTIFICADOS)!==item.PERMISOS_CERTIFICADOS||String(confirmado.PEAJES_CERTIFICADOS)!==item.PEAJES_CERTIFICADOS||String(confirmado.ROL)!==item.ROL){
   return {ok:false,error:'No se pudo verificar el guardado de los permisos en la hoja USUARIOS. Actualiza la lista antes de volver a guardar.'};
  }
  registrarAuditoria_(previous?'USER_PERMISSIONS':'USER_CREATED',{usuario:c.sesion.usuario},'Accesos de '+item.USUARIO+': '+p.join(', ')+'; habilitado: '+enabled);
  return {ok:true,verificado:true,usuario:{USUARIO:confirmado.USUARIO,NOMBRE:confirmado.NOMBRE,ROL:confirmado.ROL,habilitado:cuentaHabilitada_(confirmado),permisos:permisosCertificados_(confirmado),peajesCertificados:peajesPermitidosUsuario_(confirmado),granAdmin:esGranAdministrador_(confirmado)},mensaje:'Permisos guardados y verificados en la hoja en línea.'};
 }finally{lock.releaseLock()}
}

function listarAuditoria_(data) {
  const ctx = obtenerContextoUsuario_(data);
  if (!ctx.ok) return ctx;
  if (!puedeGestionarSoporte_(ctx.sesion)) return {ok:false,error:'No tiene permiso para consultar auditoría.'};
  const sh = getSpreadsheet_().getSheetByName(ZIMA.SHEET_AUDITORIA);
  if (!sh || sh.getLastRow() < 2) return {ok:true,rows:[]};
  const inicio = Math.max(2,sh.getLastRow()-199);
  const rows = sh.getRange(inicio,1,sh.getLastRow()-inicio+1,7).getValues().reverse().map(function(row) {
    let ingreso = {};
    if (row[1] === 'PEAJE_LOGIN') {try {const decoded = JSON.parse(row[5]);if (decoded && typeof decoded === 'object') ingreso = decoded;} catch (_) {}}
    const tecnico = /^USER_/.test(String(row[1])) || row[1] === 'TICKET_UPDATE';
    const detalle = row[1] === 'PEAJE_LOGIN' ? 'Ingreso al sistema · '+String(ingreso.peaje || '') : esUsuarioSoporte_(ctx.sesion) && !tecnico ? 'Movimiento de planilla (datos financieros reservados).' : row[5];
    return {fecha:row[0] instanceof Date ? row[0].toISOString() : String(row[0] || ''),accion:row[1],id:row[2],codigo:row[3],usuario:row[4],detalle:detalle,peaje:String(ingreso.peaje || ''),nombre:String(ingreso.nombre || '')};
  });
  return {ok:true,rows:rows};
}

function hashContrasena_(password) {

  password =
    String(
      password == null
        ? ''
        : password
    );

  const bytes =
    Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      password,
      Utilities.Charset.UTF_8
    );

  return bytes
    .map(function(byte) {
      const v =
        byte < 0
          ? byte + 256
          : byte;

      return ('0' + v.toString(16))
        .slice(-2);
    })
    .join('');
}

function esHashContrasena_(value) {

  return /^[a-f0-9]{64}$/i.test(
    String(value || '').trim()
  );
}

function verificarContrasena_(
  password,
  almacenada
) {

  password =
    String(
      password == null
        ? ''
        : password
    );

  almacenada =
    String(
      almacenada == null
        ? ''
        : almacenada
    ).trim();

  if (!password || !almacenada) {
    return false;
  }

  // Compatibilidad con instalaciones anteriores.
  if (!esHashContrasena_(almacenada)) {
    return almacenada === password;
  }

  return (
    hashContrasena_(password)
      .toLowerCase() ===
    almacenada.toLowerCase()
  );
}

function normalizarPeaje_(value) {

  const nombre = String(
    value ||
    ''
  )
    .trim()
    .replace(
      /\s+/g,
      ' '
    )
    .toUpperCase();

  const estacion=nombre.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^PEAJES?\s+(?:DE\s+)?/,'').replace(/^LA FRAGUA$/,'FRAGUA');
  return ['FRAGUA','ZARAGOZA','SANTA ISABEL'].indexOf(estacion)!==-1?estacion:nombre;
}

function cuentaAhorroCertificacion_(peaje,actual) {
  const cfg=buscarConfigPeaje_(peaje);return cfg?cfg.cuentaAhorro:String(actual||'').trim();
}

function number_(value) {

  if (
    typeof value ===
    'number'
  ) {

    return isFinite(
      value
    )
      ? value
      : 0;
  }

  if (
    value == null ||
    value === ''
  ) {

    return 0;
  }

  let s =
    String(
      value
    ).trim();

  s =
    s.replace(
      /[^\d,.-]/g,
      ''
    );

  if (
    s.indexOf('.') !== -1 &&
    s.indexOf(',') !== -1
  ) {

    s =
      s
        .replace(
          /\./g,
          ''
        )
        .replace(
          ',',
          '.'
        );

  } else if (
    s.indexOf('.') !== -1
  ) {

    /*
     * Si viene algo como 8.000.000,
     * se interpreta como 8000000.
     */

    if (
      /^\d{1,3}(\.\d{3})+$/.test(
        s
      )
    ) {

      s =
        s.replace(
          /\./g,
          ''
        );

    } else {

      s =
        s.replace(
          ',',
          '.'
        );
    }

  } else {

    s =
      s.replace(
        ',',
        '.'
      );
  }

  const n =
    Number(s);

  return isFinite(n)
    ? n
    : 0;
}

function normalizeDateString_(
  value
) {

  if (!value) {
    return '';
  }

  if (
    Object.prototype.toString.call(
      value
    ) ===
      '[object Date]' &&
    !isNaN(
      value.getTime()
    )
  ) {

    return Utilities.formatDate(
      value,
      Session.getScriptTimeZone(),
      'yyyy-MM-dd'
    );
  }

  const s =
    String(
      value
    ).trim();

  if (
    /^\d{4}-\d{2}-\d{2}$/.test(
      s
    )
  ) {

    return s;
  }

  const d =
    new Date(s);

  if (
    isNaN(
      d.getTime()
    )
  ) {

    return '';
  }

  return Utilities.formatDate(
    d,
    Session.getScriptTimeZone(),
    'yyyy-MM-dd'
  );
}

function registrarAuditoria_(
  accion,
  row,
  detalle
) {

  const ss =
    getSpreadsheet_();

  const sh =
    ss.getSheetByName(
      ZIMA.SHEET_AUDITORIA
    );

  if (!sh) {
    return;
  }

  const email =
    obtenerUsuario_();

  sh.appendRow([

    new Date(),

    accion,

    row.id ||
      '',

    row.codigo ||
      '',

    row.usuario ||
      '',

    detalle ||
      '',

    email,

    JSON.stringify({peaje:String(row.peaje||'')})

  ]);
}

function listarNotificaciones_(data) {
 const context=obtenerContextoUsuario_(data);if(!context.ok)return context;
 const user=context.sesion,now=Date.now(),ttl=15*60*1000;
 const types={
  CERTIFICADO_RECAUDO:['Certificado creado','certificados','historial'],
  CERTIFICADO_RECAUDO_CORREGIDO:['Certificado corregido','certificados','historial'],
  CERTIFICADO_RECAUDO_ANULADO:['Certificado anulado','certificados','historial'],
  CERTIFICADO_RECAUDO_ELIMINADO:['Certificado eliminado definitivamente','certificados','historial'],
  USER_CREATED:['Usuario creado','usuarios'],USER_PERMISSIONS:['Usuarios y permisos actualizados','usuarios'],
  REPORT_EDIT_ACCESS:['Configuración de reportes actualizada','reportesConfig','reportes'],
  FOSEVI_RATE:['Tarifa FOSEVI actualizada','tarifasFosevi','ingresoTransbank'],
  DAILY_VALUES:['Valores diarios guardados','ingresoTransbank'],
  INFORME_DIARIO:['Reporte Excel guardado','reportes'],
  ANNIVERSARY_THEME:['Versión aniversario actualizada','usuarios'],
  PEAJES_CONFIG:['Configuración de peajes actualizada','usuarios']
 };
 const sheet=getSpreadsheet_().getSheetByName(ZIMA.SHEET_AUDITORIA),rows=[];
 if(!sheet||sheet.getLastRow()<2)return {ok:true,rows:rows,serverNow:now};
 const admin=esGranAdministrador_(user),allowed=peajesPermitidosUsuario_(user);
 // Leer desde el final por bloques para incluir todos los eventos de los 15 minutos.
 let end=sheet.getLastRow();
 while(end>=2){
  const start=Math.max(2,end-199),batch=sheet.getRange(start,1,end-start+1,8).getValues();
  let older=false;
  for(let i=batch.length-1;i>=0;i--){
   const r=batch[i],time=new Date(r[0]).getTime(),type=String(r[1]||''),config=types[type];
   if(Number.isFinite(time)&&time<=now-ttl){older=true;continue}
   if(!config||!Number.isFinite(time)||time>now||time<=now-ttl)continue;
   if(!admin&&!config.slice(1).some(function(p){return tienePermiso_(user,p)}))continue;
   let meta={};try{meta=JSON.parse(String(r[7]||'{}'))}catch(e){}
   const scoped=/^CERTIFICADO_RECAUDO|^DAILY_VALUES$|^INFORME_DIARIO$/.test(type);
   if(!admin&&scoped){
    const stations=peajesCertificado_(meta.peaje);
    if(!stations.length||stations.some(function(p){return allowed.indexOf(p)===-1}))continue;
   }
   rows.push({id:'audit-'+(start+i),title:config[0],usuario:String(r[4]||''),referencia:String(r[2]||r[3]||''),peaje:String(meta.peaje||''),createdAt:time,expiresAt:time+ttl});
  }
  if(older)break;end=start-1;
 }
 return {ok:true,rows:rows,serverNow:now};
}

function hojaTickets_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName('ZIMATICKETS');
  if (!sh) sh = ss.insertSheet('ZIMATICKETS');
  if (!sh.getLastRow()) {
    sh.appendRow(TICKET_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, TICKET_HEADERS.length).setFontWeight('bold');
  }
  sh.getRange(1, 15, 1, 1).setValues([['conversacion']]);
  return sh;
}

function leerTickets_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2,1,sh.getLastRow()-1,TICKET_HEADERS.length).getValues().map(function(row) {
    const item = {};
    TICKET_HEADERS.forEach(function(key,index) { item[key] = row[index] instanceof Date ? row[index].toISOString() : row[index]; });
    try { item.conversacion = JSON.parse(item.conversacion || '[]'); } catch (_) { item.conversacion = []; }
    if (!Array.isArray(item.conversacion)) item.conversacion = [];
    if (!item.conversacion.length && item.respuesta) {
      item.conversacion.push({usuario:'Soporte',rol:'ADMIN',mensaje:item.respuesta,fecha:item.updatedAt || item.fecha});
    }
    return item;
  });
}

function listarTickets_(datos) {
  const ctx = obtenerContextoUsuario_(datos);
  if (!ctx.ok) return ctx;
  const admin = puedeGestionarSoporte_(ctx.sesion);
  const sh = getSpreadsheet_().getSheetByName('ZIMATICKETS');
  const rows = (sh ? leerTickets_(sh) : []).filter(function(row) {
    return admin || String(row.usuario).trim().toLowerCase() === String(ctx.sesion.usuario).trim().toLowerCase();
  }).reverse().map(function(row) { delete row.requestId; return row; });
  return {ok:true,rows:rows,admin:admin};
}

function crearTicket_(datos) {
  const ctx = obtenerContextoUsuario_(datos);
  if (!ctx.ok) return ctx;
  const titulo = String(datos.titulo || '').trim();
  const mensaje = String(datos.mensaje || '').trim();
  const email = String(datos.email || ctx.sesion.email || '').trim();
  const categoria = String(datos.categoria || 'OTRO');
  const prioridad = String(datos.prioridad || 'NORMAL');
  const requestId = String(datos.requestId || '').trim();
  if (titulo.length < 5 || titulo.length > 120) throw Error('El asunto debe tener entre 5 y 120 caracteres.');
  if (mensaje.length < 15 || mensaje.length > 6000) throw Error('Describa su caso con entre 15 y 6000 caracteres.');
  if (!emailValido_(email)) throw Error('Ingrese un correo de contacto válido.');
  if (['ACCESO','CERTIFICADOS','INFORMES','OTRO'].indexOf(categoria) < 0 || ['NORMAL','ALTA'].indexOf(prioridad) < 0) throw Error('Categoría o prioridad no válida.');
  if (!/^[a-zA-Z0-9-]{8,100}$/.test(requestId)) throw Error('Falta la identificación del envío. Recargue el portal.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let ticket;
  try {
    const sh = hojaTickets_();
    const anterior = leerTickets_(sh).find(function(row) { return row.requestId === requestId && String(row.usuario).toLowerCase() === String(ctx.sesion.usuario).toLowerCase(); });
    if (anterior) return {ok:true,id:anterior.id,yaRegistrado:true};
    ticket = {id:'ZT-'+Utilities.getUuid().toUpperCase(),requestId:requestId,fecha:new Date().toISOString(),usuario:ctx.sesion.usuario,nombre:ctx.sesion.nombre || '',peaje:ctx.sesion.peaje || '',email:email,categoria:categoria,prioridad:prioridad,titulo:titulo,mensaje:mensaje,estado:'ABIERTO',respuesta:'',updatedAt:new Date().toISOString()};
    sh.appendRow(TICKET_HEADERS.map(function(key) {
      const value = String(ticket[key] || '');
      return /^[=+@-]/.test(value) ? "'"+value : value;
    }));
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  try {
    const destino = obtenerEmailNotificacion_(ctx.sesion);
    if (!destino) throw Error('No hay correo de soporte configurado.');
    MailApp.sendEmail({
      to:destino,replyTo:email,subject:'[ZimaTicket] '+ticket.id+' · '+titulo,
      body:['Nuevo ZimaTicket',ticket.id,'Usuario: '+ticket.usuario,'Peaje: '+ticket.peaje,'Contacto: '+email,'Categoría: '+categoria,'Prioridad: '+prioridad,'Asunto: '+titulo,'',mensaje].join('\n')
    });
    return {ok:true,id:ticket.id,correoEnviado:true};
  } catch (e) {
    console.error(errorMessage_(e));
    return {ok:true,id:ticket.id,correoEnviado:false,mensaje:'El ticket quedó registrado. El correo no pudo enviarse; el administrador puede consultarlo en ZimaTicket.'};
  }
}

function actualizarTicket_(datos) {
  const ctx = obtenerContextoUsuario_(datos);
  if (!ctx.ok) return ctx;
  const admin = puedeGestionarSoporte_(ctx.sesion);
  const respuesta = String(datos.respuesta || '').trim();
  const requestId = String(datos.requestId || '').trim();
  if (respuesta.length > 6000) throw Error('La respuesta no puede superar 6000 caracteres.');
  if (!admin && !respuesta) throw Error('Escriba una respuesta.');
  if (!admin && !/^[a-zA-Z0-9-]{8,100}$/.test(requestId)) throw Error('Falta la identificación del envío.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = hojaTickets_();
    const rows = leerTickets_(sh);
    const index = rows.findIndex(function(row) { return String(row.id) === String(datos.id); });
    if (index < 0) throw Error('Ticket no encontrado.');
    const ticket = rows[index];
    if (!admin && String(ticket.usuario).trim().toLowerCase() !== String(ctx.sesion.usuario).trim().toLowerCase()) {
      return {ok:false,error:'No tiene permiso para responder este ticket.'};
    }
    const conversacion = ticket.conversacion;
    if (requestId && conversacion.some(function(m) { return m.requestId === requestId && m.usuario === ctx.sesion.usuario; })) {
      return {ok:true,yaRegistrado:true};
    }
    const estado = admin ? String(datos.estado || ticket.estado) : 'ABIERTO';
    if (['ABIERTO','EN_PROCESO','RESUELTO'].indexOf(estado) < 0) throw Error('Estado no válido.');
    if (admin && estado === 'RESUELTO' && !respuesta && !ticket.respuesta) throw Error('Escriba la solución antes de resolver el ticket.');
    const fecha = new Date().toISOString();
    if (respuesta) conversacion.push({usuario:ctx.sesion.usuario,nombre:ctx.sesion.nombre || '',rol:ctx.sesion.rol,mensaje:respuesta,fecha:fecha,requestId:requestId});
    // Google Sheets admite hasta 50.000 caracteres por celda.
    const historial = JSON.stringify(conversacion);
    if (historial.length > 49000) throw Error('La conversación alcanzó su límite. Cree un nuevo ticket para continuar.');
    const ultimaRespuesta = admin && respuesta ? respuesta : ticket.respuesta || '';
    sh.getRange(index+2,12,1,4).setValues([[estado,/^[=+@-]/.test(ultimaRespuesta)?"'"+ultimaRespuesta:ultimaRespuesta,fecha,historial]]);
    SpreadsheetApp.flush();
    registrarAuditoria_('TICKET_UPDATE',{id:ticket.id,usuario:ctx.sesion.usuario},'Ticket actualizado · Estado: '+estado);
    return {ok:true};
  } finally { lock.releaseLock(); }
}

function recortarSoporte_(
  value,
  max
) {

  value =
    String(
      value == null
        ? ''
        : value
    );

  max =
    max ||
    6000;

  if (value.length <= max) {
    return value;
  }

  return value.substring(0, max) +
    '\n...[recortado]';
}

function registrarSoporte_(
  data
) {

  data =
    data ||
    {};

  let contexto =
    null;

  try {
    contexto =
      obtenerContextoUsuario_(
        data
      );
  } catch (e) {
    contexto =
      null;
  }

  const sesion =
    contexto &&
    contexto.ok
      ? contexto.sesion
      : {
        usuario:
          data.usuario ||
          data.user ||
          '',

        nombre:
          data.nombre ||
          data.name ||
          '',

        rol:
          data.rol ||
          data.role ||
          '',

        peaje:
          data.peaje ||
          ''
      };

  const fecha =
    Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      'yyyy-MM-dd HH:mm:ss'
    );

  const tipo =
    String(
      data.tipo ||
      data.type ||
      'manual'
    ).trim();

  const titulo =
    String(
      data.titulo ||
      data.title ||
      'Solicitud de soporte'
    ).trim();

  const mensaje =
    recortarSoporte_(
      data.mensaje ||
      data.message ||
      data.error ||
      ''
    );

  const captura =
    recortarSoporte_(
      data.captura ||
      data.capture ||
      data.detalle ||
      ''
    );

  const pagina =
    String(
      data.pagina ||
      data.page ||
      ''
    ).trim();

  const navegador =
    String(
      data.navegador ||
      data.userAgent ||
      ''
    ).trim();

  try {
    const sh =
      prepararHojaSoporte_(
        getSpreadsheet_()
      );

    sh.appendRow([
      new Date(),
      tipo,
      titulo,
      mensaje,
      pagina,
      sesion.usuario || '',
      sesion.nombre || '',
      sesion.rol || '',
      sesion.peaje || '',
      navegador,
      captura,
      'ABIERTO'
    ]);
  } catch (e) {
    console.error(
      'No fue posible guardar el soporte en hoja: ' +
      errorMessage_(
        e
      )
    );
  }

  const asunto =
    'ZIMA 360 - Soporte ' +
    tipo.toUpperCase() +
    ' - ' +
    titulo;

  const html =
    '<div style="font-family:Arial,sans-serif;color:#172033;line-height:1.45">' +
    '<div style="border-left:5px solid #f4c20d;padding:4px 0 4px 14px;margin-bottom:16px">' +
    '<div style="font-size:12px;color:#6b7280;font-weight:bold;letter-spacing:1px;text-transform:uppercase">ZIMA 360</div>' +
    '<div style="font-size:20px;font-weight:800;color:#111827">Reporte de soporte en linea</div>' +
    '</div>' +
    '<table style="border-collapse:collapse;width:100%;max-width:760px">' +
    filaHtmlPlanillaPdf_('Fecha', fecha) +
    filaHtmlPlanillaPdf_('Tipo', tipo) +
    filaHtmlPlanillaPdf_('Titulo', titulo) +
    filaHtmlPlanillaPdf_('Mensaje', mensaje) +
    filaHtmlPlanillaPdf_('Pagina', pagina) +
    filaHtmlPlanillaPdf_('Usuario', sesion.usuario || '') +
    filaHtmlPlanillaPdf_('Nombre', sesion.nombre || '') +
    filaHtmlPlanillaPdf_('Rol', sesion.rol || '') +
    filaHtmlPlanillaPdf_('Peaje', sesion.peaje || '') +
    filaHtmlPlanillaPdf_('Navegador', navegador) +
    '</table>' +
    '<p style="margin:18px 0 8px;color:#4b5563"><b>Captura tecnica del error</b></p>' +
    '<pre style="white-space:pre-wrap;background:#f6f8fb;border:1px solid #d8dee8;padding:12px;border-radius:6px;max-width:760px">' +
    htmlEscape_(
      captura ||
      'Sin captura tecnica.'
    ) +
    '</pre>' +
    '</div>';

  const texto =
    [
      'ZIMA 360 - Reporte de soporte',
      'Fecha: ' + fecha,
      'Tipo: ' + tipo,
      'Titulo: ' + titulo,
      'Mensaje: ' + mensaje,
      'Pagina: ' + pagina,
      'Usuario: ' + (sesion.usuario || ''),
      'Nombre: ' + (sesion.nombre || ''),
      'Rol: ' + (sesion.rol || ''),
      'Peaje: ' + (sesion.peaje || ''),
      'Navegador: ' + navegador,
      '',
      'Captura tecnica:',
      captura
    ].join('\n');

  const destinatarios =
    obtenerEmailsUsuariosNotificacion_(
      sesion
    );

  if (!destinatarios.length) {
    return {
      ok: false,
      error:
        'No hay correos de soporte configurados.'
    };
  }

  MailApp.sendEmail({
    to:
      destinatarios.join(','),

    subject:
      asunto.substring(0, 240),

    body:
      texto,

    htmlBody:
      html
  });

  return {
    ok: true,
    enviadoA:
      destinatarios.join(','),
    fecha:
      fecha
  };
}

function emailValido_(
  value
) {

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    String(
      value ||
      ''
    ).trim()
  );
}

function extraerEmails_(
  value
) {

  const emails = [];

  String(
    value ||
    ''
  )
    .split(/[,\s;]+/)
    .forEach(function(email) {

      email =
        String(
          email ||
          ''
        ).trim();

      if (
        emailValido_(
          email
        ) &&
        emails.indexOf(email) === -1
      ) {
        emails.push(email);
      }
    });

  return emails;
}

function obtenerEmailsUsuariosNotificacion_(
  sesion
) {

  const emails = [];

  const agregar = function(value) {

    extraerEmails_(
      value
    ).forEach(function(email) {
      if (emails.indexOf(email) === -1) {
        emails.push(email);
      }
    });
  };

  agregar(
    obtenerValorConfig_(
      'CORREOS_NOTIFICACION'
    ) ||
    'sistemaplanillaszima@gmail.com'
  );

  return emails;
}

function obtenerEmailNotificacion_(
  sesion
) {

  return obtenerEmailsUsuariosNotificacion_(
    sesion
  ).join(',');
}

function notificarSeguimientoAcceso_(datos) {
  datos = datos || {};
  try {
    const usuario = String(datos.usuario || '').trim();
    const evento = String(datos.evento || 'SEGUIMIENTO').trim().toUpperCase();
    if (!usuario) return {ok:false, enviado:false, error:'Falta el usuario.'};

    // Evita correos repetidos por intentos sucesivos de inicio de sesión.
    const cache = CacheService.getScriptCache();
    const clave = 'ZIMA_ACCESS_MAIL_' + (usuario + '_' + evento).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    if (cache.get(clave)) return {ok:true, enviado:false, omitido:true};

    const destinatarios = obtenerEmailsUsuariosNotificacion_(null);
    if (!destinatarios.length) return {ok:false, enviado:false, error:'No hay destinatarios configurados.'};
    const fecha = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm:ss');
    const estado = String(datos.estado || 'SIN ESTADO').trim().toUpperCase();
    const vencimiento = datos.venceContrasena
      ? Utilities.formatDate(new Date(datos.venceContrasena), 'America/Bogota', 'yyyy-MM-dd')
      : 'No aplica';
    const asunto = 'ZIMA 360 - Seguimiento de acceso - ' + usuario + ' - ' + evento;
    const lineas = [
      'Seguimiento de cuenta ZIMA 360', '',
      'Evento: ' + evento,
      'Usuario: ' + usuario,
      'Nombre: ' + String(datos.nombre || usuario),
      'Rol: ' + String(datos.rol || ''),
      'Peaje: ' + String(datos.peaje || ''),
      'Estado de la cuenta: ' + estado,
      'Cambio de contraseña pendiente: ' + (evento === 'CAMBIO_PENDIENTE' ? 'Sí' : 'No'),
      'Fecha límite / vencimiento: ' + vencimiento,
      'Detalle: ' + String(datos.detalle || ''),
      'Fecha del evento (Bogotá): ' + fecha,
      '',
      'Por seguridad, este correo no contiene la contraseña ni su hash.'
    ];
    const filas = [
      ['Evento', evento], ['Usuario', usuario], ['Nombre', datos.nombre || usuario],
      ['Rol', datos.rol || ''], ['Peaje', datos.peaje || ''], ['Estado de la cuenta', estado],
      ['Cambio de contraseña pendiente', evento === 'CAMBIO_PENDIENTE' ? 'Sí' : 'No'],
      ['Fecha límite / vencimiento', vencimiento], ['Detalle', datos.detalle || ''],
      ['Fecha del evento (Bogotá)', fecha]
    ].map(function(fila) { return filaHtmlPlanillaPdf_(fila[0], fila[1]); }).join('');
    const html = '<div style="font-family:Arial,sans-serif;color:#172033;line-height:1.5;max-width:680px">' +
      '<h2 style="color:#103b70">Seguimiento de cuenta ZIMA 360</h2>' +
      '<table style="border-collapse:collapse;width:100%">' + filas + '</table>' +
      '<p style="padding:12px;background:#fff7df;border-radius:8px">Por seguridad, este correo no contiene la contraseña ni su hash.</p></div>';
    MailApp.sendEmail({to:destinatarios.join(','),subject:asunto,body:lineas.join('\n'),htmlBody:html});
    cache.put(clave, '1', 43200);
    return {ok:true,enviado:true,destinatarios:destinatarios.join(',')};
  } catch (e) {
    console.error('No fue posible enviar seguimiento de acceso: ' + errorMessage_(e));
    return {ok:false,enviado:false,error:errorMessage_(e)};
  }
}

function htmlEscape_(
  value
) {

  return String(
    value == null
      ? ''
      : value
  )
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function filaHtmlPlanillaPdf_(
  label,
  value
) {

  return '<tr>' +
    '<th>' +
    htmlEscape_(
      label
    ) +
    '</th>' +
    '<td>' +
    htmlEscape_(
      value
    ) +
    '</td>' +
    '</tr>';
}

function obtenerUsuario_() {

  try {

    const email =
      Session
        .getActiveUser()
        .getEmail();

    if (email) {
      return email;
    }

  } catch (e) {}

  return 'Usuario ZIMA';
}

function getSpreadsheet_() {
  if(ZIMA_SPREADSHEET_RUNTIME_)return ZIMA_SPREADSHEET_RUNTIME_;

  const id =
    PropertiesService
      .getScriptProperties()
      .getProperty(
        ZIMA.SPREADSHEET_PROPERTY
      );

  if (!id) {

    throw new Error(
      'ZIMA 360 no está configurado. Ejecute setupSistema() una vez.'
    );
  }

  try {

    ZIMA_SPREADSHEET_RUNTIME_ = SpreadsheetApp.openById(
      id
    );
    return ZIMA_SPREADSHEET_RUNTIME_;

  } catch (e) {

    throw new Error(
      'No se pudo abrir la hoja de ZIMA 360. Verifique los permisos.'
    );
  }
}

function parsePost_(e) {

  if (!e) {
    return {};
  }

  if (
    e.postData &&
    e.postData.contents
  ) {

    const raw =
      String(
        e.postData.contents
      ).trim();

    if (raw) {

      try {

        return JSON.parse(
          raw
        );

      } catch (jsonError) {}
    }
  }

  const params =
    e.parameter ||
    {};

  const result = {};

  Object.keys(
    params
  ).forEach(
    function(key) {

      result[key] =
        params[key];

    }
  );

  return result;
}

function jsonOutput_(
  obj,
  callback
) {

  callback =
    String(
      callback || ''
    ).trim();

  if (
    callback &&
    /^[A-Za-z_$][0-9A-Za-z_$]*(?:\.[A-Za-z_$][0-9A-Za-z_$]*)*$/.test(callback)
  ) {

    return ContentService
      .createTextOutput(
        callback +
        '(' +
        JSON.stringify(obj) +
        ');'
      )
      .setMimeType(
        ContentService.MimeType.JAVASCRIPT
      );
  }

  return ContentService
    .createTextOutput(
      JSON.stringify(
        obj
      )
    )
    .setMimeType(
      ContentService.MimeType.JSON
    );
}

function errorMessage_(
  error
) {

  return error &&
    error.message
    ? error.message
    : String(
        error ||
        'Error desconocido.'
      );
}

function peajesCertificado_(valor) {
  return String(valor || '').split(' + ').map(function(p) { return normalizarPeaje_(p); }).filter(Boolean).sort();
}

function siguienteConsecutivoRecaudo_(existentes) {
  const props=PropertiesService.getScriptProperties();
  if(!existentes.length){props.setProperty('CERTIFICADO_RECAUDO_CONSECUTIVO','1');return 'CR-001';}
  const max=existentes.reduce(function(n,c) {const m=String(c.ID||'').match(/^CR-(\d+)$/);return m?Math.max(n,Number(m[1])):n;},Number(props.getProperty('CERTIFICADO_RECAUDO_CONSECUTIVO')||0));
  const next=max+1;
  props.setProperty('CERTIFICADO_RECAUDO_CONSECUTIVO',String(next));
  return 'CR-'+String(next).padStart(3,'0');
}

function esGranAdministrador_(s){
 if(!s)return false;const rol=String(s.rol||s.ROL||'').trim().toUpperCase();
 const usuario=String(s.usuario||s.USUARIO||'').trim().toLowerCase();
 const propietario=String(PropertiesService.getScriptProperties().getProperty('ZIMA_GRAN_ADMIN_USUARIO')||'admin').trim().toLowerCase();
 const cargo=String(s.cargo||s.CARGO||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
 return rol==='GRAN_ADMIN'||(['ADMIN','ADMINISTRADOR'].indexOf(rol)!==-1&&(usuario===propietario||/GRAN\s*ADMIN/.test(cargo)));
}

function permisosCertificados_(u){
 const todos=['panel','certificados','informesAuto','historial','soporte','peajesCrear','peajesEditar','peajesEliminar','tarifasFosevi','ingresoTransbank','auditoriaValores','usuarios'];if(esGranAdministrador_(u))return todos;
 let p=u.PERMISOS_CERTIFICADOS||u.permisos||[];if(typeof p==='string'){try{p=JSON.parse(p)}catch(e){p=[]}}
 return Array.isArray(p)?todos.filter(function(k){return k!=='usuarios'&&(k!=='auditoriaValores'||esAdministradorValores_(u))&&p.indexOf(k)!==-1}):[];
}

function permisosEdicionReportes_(u){return []}

function leerConfiguracionEdicionReportes_(){
 const validos=['turno','dia','mes','anio'];
 try{
  const raw=obtenerValorConfig_('PERMISOS_EDICION_REPORTES');
  const permisos=raw?JSON.parse(raw):[];
  return Array.isArray(permisos)?validos.filter(function(k){return permisos.indexOf(k)!==-1}):[];
 }catch(e){return []}
}

function obtenerConfiguracionEdicionReportes_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!tienePermiso_(c.sesion,'reportesConfig'))return {ok:false,error:'Tu cuenta no tiene permiso para ver esta configuración.'};
 return {ok:true,permisos:leerConfiguracionEdicionReportes_()};
}

function guardarConfiguracionEdicionReportes_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!tienePermiso_(c.sesion,'reportesConfig'))return {ok:false,error:'Tu cuenta no tiene permiso para cambiar esta configuración.'};
 let permisos=data.permisos;if(typeof permisos==='string'){try{permisos=JSON.parse(permisos)}catch(e){return {ok:false,error:'La selección de periodos no es válida.'}}}
 const validos=['turno','dia','mes','anio'];
 if(!Array.isArray(permisos)||permisos.some(function(k){return validos.indexOf(k)<0}))return {ok:false,error:'Selecciona periodos válidos.'};
 permisos=validos.filter(function(k){return permisos.indexOf(k)!==-1});
 const ss=getSpreadsheet_();let sh=ss.getSheetByName(ZIMA.SHEET_CONFIG);if(!sh)sh=ss.insertSheet(ZIMA.SHEET_CONFIG);
 if(!sh.getLastRow())sh.getRange(1,1,1,2).setValues([['PARAMETRO','VALOR']]);
 const values=sh.getRange(1,1,sh.getLastRow(),Math.max(2,sh.getLastColumn())).getValues();
 const index=values.findIndex(function(row){return String(row[0]||'').trim().toUpperCase()==='PERMISOS_EDICION_REPORTES'});
 if(index<0)sh.appendRow(['PERMISOS_EDICION_REPORTES',JSON.stringify(permisos)]);else sh.getRange(index+1,2).setValue(JSON.stringify(permisos));
 registrarAuditoria_('REPORT_EDIT_ACCESS',{usuario:c.sesion.usuario},'Periodos habilitados para edición de reportes: '+(permisos.join(', ')||'ninguno'));
 return {ok:true,permisos:permisos,mensaje:'Accesos de edición de reportes guardados.'};
}

function filasComoObjetos_(sh){
 if(!sh||sh.getLastRow()<2)return [];
 const values=sh.getDataRange().getValues(),headers=values.shift().map(function(h){return String(h||'').trim()});
 return values.map(function(row,index){const obj={_fila:index+2};headers.forEach(function(h,i){obj[h]=row[i]});return obj}).filter(function(row){return Object.keys(row).some(function(k){return k!=='_fila'&&row[k]!==''&&row[k]!=null})});
}

function listarTarifasFosevi_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!tienePermiso_(c.sesion,'tarifasFosevi'))return {ok:false,error:'Tu cuenta no tiene permiso para consultar las tarifas FOSEVI.'};
 const rows=filasComoObjetos_(prepararHojaTarifasFosevi_(getSpreadsheet_())).map(function(r){return {anio:Number(r.ANIO),valorPorVehiculo:number_(r.VALOR_POR_VEHICULO),actualizadoPor:String(r.ACTUALIZADO_POR||''),actualizadoEn:r.ACTUALIZADO_EN instanceof Date?r.ACTUALIZADO_EN.toISOString():String(r.ACTUALIZADO_EN||'')}}).sort(function(a,b){return b.anio-a.anio});
 return {ok:true,rows:rows};
}

function guardarTarifaFosevi_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!tienePermiso_(c.sesion,'tarifasFosevi'))return {ok:false,error:'Tu cuenta no tiene permiso para ajustar la tarifa FOSEVI.'};
 const anio=Number(data.anio),valor=Number(data.valorPorVehiculo);
 if(!Number.isInteger(anio)||anio<2000||anio>2200)return {ok:false,error:'Indica un año válido.'};
 if(!Number.isSafeInteger(valor)||valor<0)return {ok:false,error:'El valor FOSEVI por vehículo debe ser un entero igual o mayor que cero.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const sh=prepararHojaTarifasFosevi_(getSpreadsheet_()),rows=filasComoObjetos_(sh),prev=rows.find(function(r){return Number(r.ANIO)===anio}),now=new Date(),headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  const item={ANIO:anio,VALOR_POR_VEHICULO:valor,ACTUALIZADO_POR:c.sesion.usuario,ACTUALIZADO_EN:now},values=headers.map(function(h){return item[h]==null?'':item[h]});
  if(prev)sh.getRange(prev._fila,1,1,headers.length).setValues([values]);else sh.appendRow(values);
  registrarAuditoria_('FOSEVI_RATE',{codigo:String(anio),usuario:c.sesion.usuario},'Tarifa FOSEVI '+anio+' actualizada: '+(prev?number_(prev.VALOR_POR_VEHICULO)+' → ':'')+valor+' COP por vehículo.');
  return {ok:true,anio:anio,valorPorVehiculo:valor,mensaje:'Tarifa FOSEVI guardada.'};
 }finally{lock.releaseLock()}
}

function listarValoresDiarios_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!tienePermiso_(c.sesion,'ingresoTransbank'))return {ok:false,error:'Tu cuenta no tiene permiso para consultar los valores diarios.'};
 const rows=filasComoObjetos_(prepararHojaValoresDiarios_(getSpreadsheet_())).map(function(r){return {id:String(r.ID||''),fecha:normalizeDateString_(r.FECHA),anio:Number(r.ANIO),peaje:String(r.PEAJE||''),vehiculos:number_(r.VEHICULOS),tarifaFosevi:number_(r.TARIFA_FOSEVI),totalFosevi:number_(r.TOTAL_FOSEVI),valorTransbank:number_(r.VALOR_TRANSBANK),creadoPor:String(r.CREADO_POR||''),creadoEn:r.CREADO_EN instanceof Date?r.CREADO_EN.toISOString():String(r.CREADO_EN||''),actualizadoPor:String(r.ACTUALIZADO_POR||''),actualizadoEn:r.ACTUALIZADO_EN instanceof Date?r.ACTUALIZADO_EN.toISOString():String(r.ACTUALIZADO_EN||'')}}).sort(function(a,b){return b.fecha.localeCompare(a.fecha)||a.peaje.localeCompare(b.peaje)});
 return {ok:true,rows:rows,peajes:leerCatalogoPeajes_(),tarifas:filasComoObjetos_(prepararHojaTarifasFosevi_(getSpreadsheet_())).map(function(r){return {anio:Number(r.ANIO),valorPorVehiculo:number_(r.VALOR_POR_VEHICULO)}})};
}

function guardarValorDiario_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!tienePermiso_(c.sesion,'ingresoTransbank'))return {ok:false,error:'Tu cuenta no tiene permiso para ingresar o corregir valores diarios.'};
 const fecha=String(data.fecha||'').trim(),peaje=nombrePeajeCanonico_(data.peaje),vehiculos=Number(data.vehiculos),valorTransbank=Number(data.valorTransbank);
 const parsed=new Date(fecha+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==fecha)return {ok:false,error:'Selecciona una fecha válida.'};
 if(!buscarConfigPeaje_(peaje))return {ok:false,error:'Selecciona un peaje configurado.'};
 if(!Number.isSafeInteger(vehiculos)||vehiculos<0)return {ok:false,error:'La cantidad de vehículos debe ser un entero igual o mayor que cero.'};
 if(!Number.isSafeInteger(valorTransbank)||valorTransbank<0)return {ok:false,error:'El valor de Transbank debe ser un entero igual o mayor que cero.'};
 const anio=Number(fecha.slice(0,4)),tarifa=filasComoObjetos_(prepararHojaTarifasFosevi_(getSpreadsheet_())).find(function(r){return Number(r.ANIO)===anio});
 if(!tarifa)return {ok:false,error:'Primero configura la tarifa FOSEVI por vehículo para '+anio+'.'};
 const total=vehiculos*number_(tarifa.VALOR_POR_VEHICULO);if(!Number.isSafeInteger(total))return {ok:false,error:'El valor calculado de FOSEVI supera el máximo permitido.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const sh=prepararHojaValoresDiarios_(getSpreadsheet_()),rows=filasComoObjetos_(sh),prev=rows.find(function(r){return normalizeDateString_(r.FECHA)===fecha&&normalizarPeaje_(r.PEAJE)===normalizarPeaje_(peaje)}),now=new Date(),id=prev?String(prev.ID):Utilities.getUuid(),headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  const item={ID:id,FECHA:fecha,ANIO:anio,PEAJE:peaje,VEHICULOS:vehiculos,TARIFA_FOSEVI:number_(tarifa.VALOR_POR_VEHICULO),TOTAL_FOSEVI:total,VALOR_TRANSBANK:valorTransbank,CREADO_POR:prev?prev.CREADO_POR:c.sesion.usuario,CREADO_EN:prev?prev.CREADO_EN:now,ACTUALIZADO_POR:c.sesion.usuario,ACTUALIZADO_EN:now},values=headers.map(function(h){return item[h]==null?'':item[h]});
  if(prev)sh.getRange(prev._fila,1,1,headers.length).setValues([values]);else sh.appendRow(values);
  const antes=prev?' Antes: '+number_(prev.VEHICULOS)+' vehículos × '+number_(prev.TARIFA_FOSEVI)+' = FOSEVI '+number_(prev.TOTAL_FOSEVI)+' COP · Transbank '+number_(prev.VALOR_TRANSBANK)+' COP.':'';
  registrarAuditoria_('DAILY_VALUES',{id:id,codigo:fecha,peaje:peaje,usuario:c.sesion.usuario},(prev?'Corrección':'Ingreso')+' de valores · '+peaje+' · '+fecha+' · vehículos: '+vehiculos+' × '+item.TARIFA_FOSEVI+' = FOSEVI '+total+' COP · Transbank '+valorTransbank+' COP.'+antes);
  return {ok:true,row:{id:id,fecha:fecha,anio:anio,peaje:peaje,vehiculos:vehiculos,tarifaFosevi:item.TARIFA_FOSEVI,totalFosevi:total,valorTransbank:valorTransbank},mensaje:prev?'Valores diarios corregidos.':'Valores diarios guardados.'};
 }finally{lock.releaseLock()}
}

function listarAuditoriaValores_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;if(!tienePermiso_(c.sesion,'auditoriaValores'))return {ok:false,error:'Tu cuenta no tiene permiso para consultar la auditoría de valores.'};
 const sh=getSpreadsheet_().getSheetByName(ZIMA.SHEET_AUDITORIA);if(!sh||sh.getLastRow()<2)return {ok:true,rows:[]};
 const start=Math.max(2,sh.getLastRow()-999),rows=sh.getRange(start,1,sh.getLastRow()-start+1,7).getValues().reverse().filter(function(r){return ['FOSEVI_RATE','DAILY_VALUES','CERTIFICADO_RECAUDO','CERTIFICADO_RECAUDO_CORREGIDO','CERTIFICADO_RECAUDO_ANULADO','CERTIFICADO_RECAUDO_ELIMINADO','INFORME_DIARIO'].indexOf(String(r[1]||''))!==-1}).map(function(r){return {fecha:r[0] instanceof Date?r[0].toISOString():String(r[0]||''),accion:String(r[1]||''),id:String(r[2]||''),periodo:String(r[3]||''),usuario:String(r[4]||''),detalle:String(r[5]||'')}});
 return {ok:true,rows:rows};
}

function prepararHojasInformes_(ss){
 const definiciones=[['INFORMES_DIARIOS',['ID','FECHA','PEAJE','ARCHIVO','HOJA','HASH','ESTADO','CELDAS','CREADO_POR','CREADO_EN','PARTES']],['INFORMES_DATOS',['ID','PARTE','DATOS_JSON']]];
 return definiciones.map(function(d){let sh=ss.getSheetByName(d[0]);if(!sh)sh=ss.insertSheet(d[0]);if(!sh.getLastRow()){sh.getRange(1,1,1,d[1].length).setValues([d[1]]);sh.setFrozenRows(1)}return sh});
}

function informePublico_(r){return {original:Boolean(r.XLSX_RANGO),id:String(r.ID),fecha:normalizeDateString_(r.FECHA),peaje:String(r.PEAJE||''),archivo:String(r.ARCHIVO||''),hoja:String(r.HOJA||''),estado:String(r.ESTADO||''),automatico:totalesValidos_(r.EFECTIVO,r.IPREV),celdas:Number(r.CELDAS),creadoPor:String(r.CREADO_POR||''),creadoEn:r.CREADO_EN instanceof Date?r.CREADO_EN.toISOString():String(r.CREADO_EN||'')}}

function totalesValidos_(efectivo,iprev){
 return [efectivo,iprev].every(function(n){return Number.isSafeInteger(n)&&n>=0});
}

function totalesInformes_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!tienePermiso_(c.sesion,'certificados')||!tienePermiso_(c.sesion,'informesAuto'))return {ok:false,error:'Sin acceso a los informes automáticos.'};
 const desde=String(data.desde||''),hasta=String(data.hasta||'');
 const dias=(Date.parse(hasta)-Date.parse(desde))/86400000;
 if(!Number.isInteger(dias)||dias<0||dias>2||![desde,hasta].every(function(f){return new Date(f).toISOString().slice(0,10)===f}))return {ok:false,error:'Selecciona entre uno y tres días.'};
 const allowed=peajesPermitidosUsuario_(c.sesion),selected=peajesCertificado_(data.peaje);
 const rows=[];
 filasComoObjetos_(getSpreadsheet_().getSheetByName('INFORMES_DIARIOS')).forEach(function(r){
  const key=normalizarPeaje_(r.PEAJE),fecha=normalizeDateString_(r.FECHA);
  if(r.ESTADO!=='GUARDADO'||!allowed.includes(key)||!selected.includes(key)||fecha<desde||fecha>hasta||!totalesValidos_(r.EFECTIVO,r.IPREV))return;
  rows.push({fecha:fecha,peaje:r.PEAJE,totalEntregado:r.EFECTIVO,totalIpRev:r.IPREV});
 });
 return {ok:true,rows:rows};
}

// El contexto recalcula granAdmin con el usuario vigente de la hoja, nunca con el dato enviado por el cliente.
function contextoPublicacionInformes_(data){
 const c=obtenerContextoUsuario_(data);
 if(!c.ok)return c;
 if(c.sesion.granAdmin!==true)return {ok:false,code:'INFORMES_ADMIN_REQUIRED',error:'Solo el Gran Administrador puede publicar y consultar los informes diarios.'};
 return c;
}

function listarInformesDiarios_(data){
 const c=contextoPublicacionInformes_(data);if(!c.ok)return c;
 const sh=getSpreadsheet_().getSheetByName('INFORMES_DIARIOS');
 const rows=filasComoObjetos_(sh).filter(function(r){return r.ESTADO==='GUARDADO'}).map(informePublico_).sort(function(a,b){return b.fecha.localeCompare(a.fecha)||a.peaje.localeCompare(b.peaje)});
 return {ok:true,rows:rows,peajes:leerCatalogoPeajes_()};
}

function obtenerDetalleInforme_(data){
 const c=contextoPublicacionInformes_(data);if(!c.ok)return c;
 const ss=getSpreadsheet_(),row=filasComoObjetos_(ss.getSheetByName('INFORMES_DIARIOS')).find(function(r){return String(r.ID)===String(data.id)&&r.ESTADO==='GUARDADO'});
 if(!row)return {ok:false,error:'Informe no encontrado.'};
 const parts=filasComoObjetos_(ss.getSheetByName('INFORMES_DATOS')).filter(function(r){return String(r.ID)===String(row.ID)}).sort(function(a,b){return Number(a.PARTE)-Number(b.PARTE)});
 if(parts.length!==Number(row.PARTES)||parts.some(function(p,i){return Number(p.PARTE)!==i+1}))return {ok:false,error:'Los datos del informe están incompletos. No se mostrarán valores parciales.'};
 try{const detalle=JSON.parse(parts.map(function(p){return JSON.parse(String(p.DATOS_JSON))}).join(''));if(!Array.isArray(detalle.cells)||detalle.cells.length!==Number(row.CELDAS))throw Error('Incompleto');return {ok:true,informe:informePublico_(row),detalle:detalle}}catch(e){return {ok:false,error:'No fue posible leer los datos completos del informe.'}}
}

// El original se conserva aparte para no leer archivos completos al listar los informes.
function guardarOriginalInforme_(ss,id,base64){
 let sh=ss.getSheetByName('INFORMES_XLSX');
 if(!sh)sh=ss.insertSheet('INFORMES_XLSX');
 if(!sh.getLastRow()){
  sh.getRange(1,1,1,3).setValues([['ID','PARTE','BASE64']]);
  sh.setFrozenRows(1);
 }
 const start=sh.getLastRow()+1,parts=[];
 for(let i=0;i<base64.length;i+=44000)parts.push([id,String(parts.length+1),JSON.stringify(base64.slice(i,i+44000))]);
 const extra=start+parts.length-1-sh.getMaxRows();
 if(extra>0)sh.insertRowsAfter(sh.getMaxRows(),extra);
 sh.getRange(start,1,parts.length,3).setNumberFormat('@').setValues(parts);
 return 'xlsx:'+start+':'+parts.length;
}

function descargarOriginalInforme_(data){
 const c=contextoPublicacionInformes_(data);if(!c.ok)return c;
 const ss=getSpreadsheet_();
 const row=filasComoObjetos_(ss.getSheetByName('INFORMES_DIARIOS')).find(function(r){
  return r.ESTADO==='GUARDADO'&&String(r.ID)===String(data.id);
 });
 if(!row)return {ok:false,error:'Informe no encontrado.'};
 return leerOriginalInforme_(ss,row);
}

function leerOriginalInforme_(ss,row){
 const range=/^xlsx:(\d+):(\d+)$/.exec(String(row.XLSX_RANGO||''));
 if(!range)return {ok:false,error:'Este informe no tiene un Excel original adjunto.'};
 try{
  const start=Number(range[1]),count=Number(range[2]);
  if(start<2||count<1||count>636)throw Error();
  const parts=ss.getSheetByName('INFORMES_XLSX').getRange(start,1,count,3).getValues();
  const base64=parts.map(function(p,i){
   if(String(p[0])!==String(row.ID)||Number(p[1])!==i+1)throw Error();
   return JSON.parse(p[2]);
  }).join('');
  return {ok:true,original:base64,hash:String(row.HASH),archivo:String(row.ARCHIVO)};
 }catch(e){return {ok:false,error:'El archivo guardado está incompleto. No se descargó.'}}
}

function confirmarInformeEnNube_(sh,id,data,duplicado){
 SpreadsheetApp.flush();
 const row=filasComoObjetos_(sh).find(function(r){return String(r.ID)===String(id)&&r.ESTADO==='GUARDADO'});
 const error={ok:false,error:'No se pudo confirmar el archivo en Google Sheets. Reintenta con el mismo Excel.'};
 if(!row||String(row.HASH)!==data.hash)return error;
 if(data.original){
  const saved=leerOriginalInforme_(getSpreadsheet_(),row);
  if(!saved.ok||saved.original!==data.original)return error;
 }
 return {ok:true,informe:informePublico_(row),duplicado:duplicado,originalVerificado:Boolean(data.original),
  mensaje:duplicado?'El informe ya estaba en Google Sheets.':'Informe guardado en Google Sheets.'};
}

function validarOriginalInforme_(base64,hash){
 if(typeof base64!=='string'||!base64.startsWith('UEsDB')||base64.length>27962028)return false;
 try{
  const bytes=Utilities.base64Decode(base64);
  if(bytes.length>20*1024*1024)return false;
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes);
  return digest.map(function(n){return ('0'+(n&255).toString(16)).slice(-2)}).join('')===hash;
 }catch(e){return false}
}

function guardarInformeDiario_(data){
 const c=contextoPublicacionInformes_(data);if(!c.ok)return c;
 if(!totalesValidos_(data.totalEntregado,data.totalIpRev))return {ok:false,error:'Revisa el efectivo y el IP/REV.'};
 const fecha=String(data.fecha||''),parsed=new Date(fecha+'T00:00:00Z'),peaje=nombrePeajeCanonico_(data.peaje),hash=String(data.hash||''),archivo=String(data.archivo||'').trim(),hoja=String(data.hoja||'').trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==fecha)return {ok:false,error:'Confirma una fecha válida para el informe.'};
 if(!buscarConfigPeaje_(peaje))return {ok:false,error:'Selecciona un peaje configurado.'};
 if(!/^[a-f0-9]{64}$/.test(hash)||!archivo||archivo.length>250||!hoja||hoja.length>100)return {ok:false,error:'Faltan los datos del archivo de origen. Vuelve a cargar el Excel.'};
 if(data.original!==undefined&&(!/\.xlsx$/i.test(archivo)||!validarOriginalInforme_(data.original,hash)))return {ok:false,error:'No se pudo verificar el Excel original. Vuelve a seleccionar el archivo.'};
 let detalle=data.detalle;if(typeof detalle==='string'){try{detalle=JSON.parse(detalle)}catch(e){return {ok:false,error:'El contenido del informe no es válido.'}}}
 if(!detalle||!Array.isArray(detalle.cells)||!detalle.cells.length||detalle.cells.length>10000||!Number.isInteger(detalle.rowCount)||detalle.rowCount<1||detalle.rowCount>2000||!Number.isInteger(detalle.columnCount)||detalle.columnCount<1||detalle.columnCount>100)return {ok:false,error:'La primera hoja no contiene datos válidos para guardar.'};
 const addresses={};let invalid=false;
 detalle.cells.forEach(function(cell){
  if(!cell||typeof cell.address!=='string'||typeof cell.text!=='string'||cell.text.length>30000||!(cell.raw===null||typeof cell.raw==='string')||!(cell.formula===null||typeof cell.formula==='string')||!(cell.type===null||typeof cell.type==='string')){invalid=true;return}
  const match=cell.address.match(/^([A-Z]{1,3})([1-9]\d*)$/),col=match?match[1].split('').reduce(function(n,l){return n*26+l.charCodeAt(0)-64},0):0;
  if(!match||Number(match[2])>detalle.rowCount||col>detalle.columnCount||addresses[cell.address])invalid=true;
  addresses[cell.address]=true;
 });
 if(invalid)return {ok:false,error:'Hay celdas inválidas o repetidas. No se guardó un informe parcial.'};
 const contenido=JSON.stringify({rowCount:detalle.rowCount,columnCount:detalle.columnCount,cells:detalle.cells.map(function(cell){return {address:cell.address,text:cell.text,raw:cell.raw,formula:cell.formula,type:cell.type}}),warnings:Array.isArray(detalle.warnings)?detalle.warnings.map(String):[]});
 if(contenido.length>1500000)return {ok:false,error:'Los datos del informe superan el tamaño admitido.'};
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  const sheets=prepararHojasInformes_(getSpreadsheet_()),sh=sheets[0],datos=sheets[1],rows=filasComoObjetos_(sh).filter(function(r){return r.ESTADO==='GUARDADO'}),same=rows.find(function(r){return String(r.HASH)===hash});
  const existing=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const missing=['EFECTIVO','IPREV','XLSX_RANGO'].filter(function(h){return !existing.includes(h)});
  if(missing.length)sh.getRange(1,existing.length+1,1,missing.length).setValues([missing]);
  if(same){if(normalizeDateString_(same.FECHA)!==fecha||normalizarPeaje_(same.PEAJE)!==normalizarPeaje_(peaje))return {ok:false,error:'Este archivo ya está guardado para '+normalizeDateString_(same.FECHA)+' · '+same.PEAJE+'.'};
   if(data.original&&!same.XLSX_RANGO){
    const col=existing.concat(missing).indexOf('XLSX_RANGO')+1;
    same.XLSX_RANGO=guardarOriginalInforme_(getSpreadsheet_(),same.ID,data.original);
    sh.getRange(same._fila,col).setValues([[same.XLSX_RANGO]]);
    SpreadsheetApp.flush();
   }
   // Un informe anterior al uso automático puede completar sus totales con el mismo Excel.
   if(!totalesValidos_(same.EFECTIVO,same.IPREV)){
    const fields=existing.concat(missing);
    sh.getRange(same._fila,fields.indexOf('EFECTIVO')+1).setValues([[data.totalEntregado]]);
    sh.getRange(same._fila,fields.indexOf('IPREV')+1).setValues([[data.totalIpRev]]);
    SpreadsheetApp.flush();
    registrarAuditoria_('INFORME_DIARIO',{id:same.ID,codigo:fecha,peaje:peaje,usuario:c.sesion.usuario},'Totales habilitados para '+peaje);
    same.EFECTIVO=data.totalEntregado;same.IPREV=data.totalIpRev;
   }
   return confirmarInformeEnNube_(sh,same.ID,data,true);}
  if(rows.some(function(r){return normalizeDateString_(r.FECHA)===fecha&&normalizarPeaje_(r.PEAJE)===normalizarPeaje_(peaje)}))return {ok:false,error:'Ya existe un informe para esta fecha y peaje. Consúltalo en Informes diarios; no se sobrescribió.'};
  const id=Utilities.getUuid(),parts=[];for(let i=0;i<contenido.length;i+=35000)parts.push([id,parts.length+1,contenido.slice(i,i+35000)]);
  // Cada fragmento es una cadena JSON: empieza por comillas y nunca se ejecuta como fórmula.
  const start=datos.getLastRow()+1;datos.getRange(start,1,parts.length,3).setNumberFormat('@').setValues(parts.map(function(p){return [p[0],String(p[1]),JSON.stringify(p[2])]}));
  const item={XLSX_RANGO:data.original?guardarOriginalInforme_(getSpreadsheet_(),id,data.original):'',EFECTIVO:data.totalEntregado,IPREV:data.totalIpRev,ID:id,FECHA:fecha,PEAJE:peaje,ARCHIVO:archivo,HOJA:hoja,HASH:hash,ESTADO:'GUARDADO',CELDAS:detalle.cells.length,CREADO_POR:c.sesion.usuario,CREADO_EN:new Date(),PARTES:parts.length},headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(String);
  sh.appendRow(headers.map(function(h){const value=item[h]==null?'':item[h];return typeof value==='string'&&/^[=+@-]/.test(value)?"'"+value:value}));
  const confirmado=confirmarInformeEnNube_(sh,id,data,false);
  if(!confirmado.ok)return confirmado;
  registrarAuditoria_('INFORME_DIARIO',{id:id,codigo:fecha,peaje:peaje,usuario:c.sesion.usuario},'Informe de '+peaje+' guardado desde '+archivo+' · hoja '+hoja+' · '+detalle.cells.length+' celdas de origen.');
  return confirmado;
 }finally{lock.releaseLock()}
}

function cuentaHabilitada_(u){return esGranAdministrador_(u)||(['JEFE','COORDINADOR_RECAUDO','SOPORTE'].indexOf(String(u.ROL||u.rol||'').trim().toUpperCase())!==-1&&String(u.HABILITADO_CERTIFICADOS||'').toUpperCase()==='SI')}

function tienePermiso_(s,p){if(p==='reportes'||p==='reportesConfig')return false;if(p==='auditoriaValores'&&!esAdministradorValores_(s))return false;return esGranAdministrador_(s)||permisosCertificados_(s).indexOf(p)!==-1}
function esAdministradorValores_(s){return esGranAdministrador_(s)||['ADMIN','ADMINISTRADOR'].indexOf(String(s&&(s.rol||s.ROL)||'').toUpperCase())!==-1}

function autenticarUsuarioBase_(
  usuario,
  password,
  portal
) {

  try {

    const ss =
      getSpreadsheet_();

    const sh =
      prepararHojaUsuarios_(ss);

    crearUsuariosIniciales_(ss);

    usuario =
      String(
        usuario || ''
      ).trim();

    password =
      String(
        password || ''
      );

    if (
      !usuario ||
      !password
    ) {

      return {
        ok: false,
        mensaje:
          'Ingrese usuario y contraseña.'
      };
    }

    const lastRow =
      sh.getLastRow();

    if (lastRow < 2) {

      return {
        ok: false,
        mensaje:
          'No hay usuarios registrados en la hoja USUARIOS.'
      };
    }

    const columnaCambio = obtenerColumnaCambioContrasena_(sh);
    const datos =
      sh
        .getRange(
          2,
          1,
          lastRow - 1,
          Math.max(sh.getLastColumn(), ZIMA.USUARIOS_HEADERS.length)
        )
        .getValues();

    for (
      let i = 0;
      i < datos.length;
      i++
    ) {

      const fila =
        datos[i];

      const usuarioBD =
        String(
          fila[1] || ''
        ).trim();

      const passwordBD =
        String(
          fila[2] || ''
        ).trim();

      const nombre =
        String(
          fila[3] || ''
        ).trim();

      const rol =
        String(
          fila[4] || ''
        )
          .trim()
          .toUpperCase();

      const peaje =
        String(
          fila[5] || ''
        ).trim();

      const estado =
        String(
          fila[6] || ''
        )
          .trim()
          .toUpperCase();

      const email =
        String(
          fila[9] || ''
        ).trim();

      const telefono =
        String(
          fila[10] || ''
        ).trim();

      const cargo =
        String(
          fila[11] || ''
        ).trim();

      const foto =
        obtenerFotoUsuarioPersistente_(
          usuarioBD,
          String(
            fila[12] || ''
          ).trim()
        );

      const usuarioCoincide =
        usuarioBD.toLowerCase() ===
        usuario.toLowerCase();

      const passwordCoincide =
        verificarContrasena_(
          password,
          passwordBD
        );

      if (
        usuarioCoincide &&
        passwordCoincide
      ) {

        // Si el usuario venía de una versión anterior
        // con contraseña en texto plano, la migramos
        // automáticamente al primer inicio de sesión.
        if (
          passwordCoincide &&
          !esHashContrasena_(passwordBD)
        ) {
          sh
            .getRange(i + 2, 3)
            .setValue(
              hashContrasena_(password)
            );
        }

        if (
          estado !==
          'ACTIVO'
        ) {

          notificarSeguimientoAcceso_({
            usuario: usuarioBD,
            nombre: nombre,
            rol: rol,
            peaje: peaje,
            estado: estado,
            evento: 'ACCESO_INACTIVO',
            detalle: 'Se intentó iniciar sesión con una cuenta inactiva.'
          });

          return {
            ok: false,
            mensaje:
              'El usuario "' +
              usuarioBD +
              '" se encuentra INACTIVO.'
          };
        }

        if (String(portal || '').toLowerCase() === 'soporte' &&
            ['SOPORTE', 'GRAN_ADMIN', 'ADMIN', 'ADMINISTRADOR'].indexOf(rol) === -1) {
          return {ok: false, mensaje: 'Este acceso es exclusivo de Soporte y administradores. Use el ingreso general de ZIMA 360.'};
        }

        sh
          .getRange(
            i + 2,
            9
          )
          .setValue(
            new Date()
          );

        const usuarioSesion = {
          usuario:
            usuarioBD,

          nombre:
            nombre ||
            usuarioBD,

          rol:
            rol ||
            'PEAJE',

          peaje:
            peaje ||
            'TODOS',

          estado:
            estado,

          email:
            email,

          telefono:
            telefono,

          cargo:
            cargo,

          foto:
            foto,

          loginAt:
            new Date().toISOString()
        };

        const token =
          crearSesion_(
            usuarioSesion
          );

        return {

          ok: true,

          token:
            token,

          sessionToken:
            token,

          sesion:
            token,

          usuario:
            usuarioBD,

          nombre:
            nombre ||
            usuarioBD,

          rol:
            rol ||
            'PEAJE',

          peaje:
            peaje ||
            'TODOS',

          estado:
            estado,

          email:
            email,

          telefono:
            telefono,

          cargo:
            cargo,

          foto:
            foto,

          usuarioData: {
            usuario:
              usuarioBD,

            nombre:
              nombre ||
              usuarioBD,

            rol:
              rol ||
              'PEAJE',

            peaje:
              peaje ||
              'TODOS',

            estado:
              estado,

            email:
              email,

            telefono:
              telefono,

            cargo:
              cargo,

            foto:
              foto
          },

          mensaje:
            'Inicio de sesión correcto.'
        };
      }
    }

    return {
      ok: false,
      mensaje:
        'Usuario o contraseña incorrectos.'
    };

  } catch (error) {

    console.error(error);

    return {
      ok: false,
      mensaje:
        'No fue posible validar el usuario: ' +
        errorMessage_(error)
    };
  }
}

/* Configuración compartida: fuente única en las propiedades de Apps Script. */
function leerConfiguracionSistema_(){
 const defaults={name:'CERTISOFZIMA',version:'4.1.0',description:'GESTIÓN DE CERTIFICADOS',logoUrl:'',font:'original',textScale:100,printEnabled:false,updatedAt:''};
 const sh=getSpreadsheet_().getSheetByName(ZIMA.SHEET_CONFIG);
 if(sh&&sh.getLastRow()){
  const rows=sh.getRange(1,1,sh.getLastRow(),2).getValues();
  const row=rows.find(function(r){return String(r[0])==='SYSTEM_SETTINGS'});
  if(row&&row[1]){const saved=Object.assign(defaults,JSON.parse(String(row[1])));if(['3.1.0','3.3.0','3.3.1'].indexOf(String(saved.version))!==-1)saved.version=ZIMA.VERSION;return saved;}
 }
 const raw=PropertiesService.getScriptProperties().getProperty('ZIMA_SYSTEM_SETTINGS');
 if(!raw)return defaults;const saved=Object.assign(defaults,JSON.parse(raw));if(['3.1.0','3.3.0','3.3.1'].indexOf(String(saved.version))!==-1)saved.version=ZIMA.VERSION;return saved;
}
function obtenerConfiguracionSistema_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 return {ok:true,config:leerConfiguracionSistema_()};
}
function guardarConfiguracionSistema_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el gran administrador puede modificar la configuración del sistema.'};
 const input=data.config||{},config={name:String(input.name||'').trim(),version:String(input.version||'').trim(),description:String(input.description||'').trim(),logoUrl:String(input.logoUrl||'').trim(),font:String(input.font||''),textScale:Number(input.textScale),printEnabled:input.printEnabled===true};
 if(!config.name||config.name.length>60||!config.version||config.version.length>30||!config.description||config.description.length>120||/[\x00-\x1f<>]/.test(config.name+config.version+config.description))return {ok:false,error:'Revisa el nombre, la versión y la descripción.'};
 const embedded=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(config.logoUrl);
 if(config.logoUrl&&!(embedded&&config.logoUrl.length<=40000)&&!(config.logoUrl.length<=1500&&/^https:\/\/[^\s/@?#]+(?:[/?#][^\s]*)?$/i.test(config.logoUrl)))return {ok:false,error:'Selecciona un logo PNG, JPG o WebP valido.'};
 if(embedded){
  const bytes=Utilities.base64Decode(embedded[2]),sig=bytes.slice(0,12).map(function(b){return (b+256)%256});
  const valid=embedded[1]==='png'?sig.slice(0,8).join(',')==='137,80,78,71,13,10,26,10':embedded[1]==='jpeg'?sig[0]===255&&sig[1]===216&&sig[2]===255:sig.slice(0,4).join(',')==='82,73,70,70'&&sig.slice(8,12).join(',')==='87,69,66,80';
  if(!valid)return {ok:false,error:'El archivo no contiene una imagen valida.'};
 }
 if(['original','Arial','Segoe UI','Verdana','Georgia'].indexOf(config.font)===-1||[100,110,120].indexOf(config.textScale)===-1)return {ok:false,error:'Selecciona una tipografía y un tamaño válidos.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const previous=leerConfiguracionSistema_();if(String(data.revision||'')!==previous.updatedAt)return {ok:false,error:'Otro administrador modificó la configuración. Consulta la versión actual.'};
  config.updatedAt=new Date().toISOString();
  const ss=getSpreadsheet_();let sh=ss.getSheetByName(ZIMA.SHEET_CONFIG);if(!sh)sh=ss.insertSheet(ZIMA.SHEET_CONFIG);
  if(!sh.getLastRow())sh.getRange(1,1,1,2).setValues([['PARAMETRO','VALOR']]);
  const rows=sh.getRange(1,1,sh.getLastRow(),2).getValues(),index=rows.findIndex(function(r){return String(r[0])==='SYSTEM_SETTINGS'});
  if(index<0)sh.appendRow(['SYSTEM_SETTINGS',JSON.stringify(config)]);else sh.getRange(index+1,2).setValue(JSON.stringify(config));
  SpreadsheetApp.flush();
  registrarAuditoria_('SYSTEM_SETTINGS',{usuario:c.sesion.usuario},'Identidad y tipografía del sistema actualizadas.');
  return {ok:true,config:config};
 }finally{lock.releaseLock()}
}

function autorizarImpresionCertificado_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!leerConfiguracionSistema_().printEnabled)return {ok:false,error:"La impresion esta deshabilitada por el gran administrador."};
 if(!tienePermiso_(c.sesion,"historial")&&!tienePermiso_(c.sesion,"certificados"))return {ok:false,error:"No tienes permiso para imprimir certificados."};
 const result=listarCertificadosRecaudo_({soloCertificados:"true",token:data.token||data.sessionToken||data.sesion},c);if(!result.ok)return result;
 const record=(result.rows||[]).find(function(r){return String(r.id)===String(data.certificadoId)&&String(r.estado).toUpperCase()==="APROBADO"});
 if(!record)return {ok:false,error:"Certificado no disponible o sin acceso a sus peajes."};
 registrarAuditoria_("CERTIFICADO_PRINT",{id:record.id,usuario:c.sesion.usuario},"Impresion de certificado autorizada.");
 return {ok:true,certificado:record};
}

function consultarGestionPeajes_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!['peajesCrear','peajesEditar','peajesEliminar'].some(function(p){return tienePermiso_(c.sesion,p)}))return {ok:false,error:'No tienes permiso para gestionar peajes.'};
 return {ok:true,peajes:leerCatalogoPeajes_()};
}
function gestionarPeaje_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 const permiso={crear:'peajesCrear',editar:'peajesEditar',eliminar:'peajesEliminar'}[data.operacion];
 if(!permiso||!tienePermiso_(c.sesion,permiso))return {ok:false,error:'No tienes permiso para esta operacion sobre peajes.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const list=leerCatalogoPeajes_(),key=normalizarPeaje_(data.nombreOriginal||''),index=list.findIndex(function(p){return normalizarPeaje_(p.nombre)===key});
  if(data.operacion!=='crear'&&index<0)return {ok:false,error:'El peaje ya no existe. Actualiza la lista.'};
  if(data.operacion!=='crear'&&JSON.stringify(data.original)!==JSON.stringify(list[index]))return {ok:false,error:'Otra persona modifico este peaje. Actualiza la lista antes de continuar.'};
  if(data.operacion==='eliminar'){
   if(list.length===1)return {ok:false,error:'Debe conservarse al menos un peaje.'};
   list.splice(index,1);
  }else{
   const input=data.peaje||{},item={nombre:input.nombre,concesion:input.concesion,nit:input.nit,cuentaAhorro:input.cuentaAhorro,activo:true};
   if(data.operacion==='crear')list.push(item);else list[index]=item;
  }
  return guardarCatalogoPeajes_(Object.assign({},data,{peajes:list}),true);
 }finally{lock.releaseLock()}
}

/* Mantenimiento compartido, con horario de Colombia y excepción administrativa. */
function leerMantenimiento_(){
 const raw=PropertiesService.getScriptProperties().getProperty('ZIMA_MAINTENANCE');
 return raw?JSON.parse(raw):{mode:'off',start:'',end:'',updatedAt:''};
}
function estadoMantenimiento_(now){
 const c=leerMantenimiento_(),time=now==null?Date.now():now;
 return {active:c.mode!=='off'&&time>=Date.parse(c.start)&&time<Date.parse(c.end),mode:c.mode,start:c.start,end:c.end,serverNow:time};
}
function consultarMantenimiento_(data){
 let bypass=false;
 if(data.token||data.sessionToken||data.sesion){const c=obtenerContextoUsuario_(data);bypass=c.ok&&esGranAdministrador_(c.sesion)}
 return Object.assign({ok:true,bypass:bypass},estadoMantenimiento_());
}
function configuracionMantenimiento_(data){
 const c=obtenerContextoUsuario_(data);if(!c.ok)return c;
 if(!esGranAdministrador_(c.sesion))return {ok:false,error:'Solo el Gran Administrador puede configurar el mantenimiento.'};
 return {ok:true,config:leerMantenimiento_(),status:estadoMantenimiento_()};
}
function bloqueoMantenimiento_(data,action){
 if(['login','logout','sesion','identidadsistema','temaaniversario'].indexOf(action)!==-1)return null;
 if(!estadoMantenimiento_().active)return null;
 const c=obtenerContextoUsuario_(data);
 return c.ok&&esGranAdministrador_(c.sesion)?null:{ok:false,code:'MAINTENANCE',error:'El sistema está en mantenimiento. Espera a que finalice para continuar.'};
}
function guardarMantenimiento_(data){
 const context=obtenerContextoUsuario_(data);if(!context.ok)return context;
 if(!esGranAdministrador_(context.sesion))return {ok:false,error:'Solo el Gran Administrador puede configurar el mantenimiento.'};
 const input=data.config||{},mode=String(input.mode||'');
 if(['off','now','scheduled'].indexOf(mode)===-1)return {ok:false,error:'Selecciona un modo de mantenimiento válido.'};
 function parseLocal(value){
  const s=String(value||'');if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))return NaN;
  const n=Date.parse(s+':00-05:00');
  return Number.isFinite(n)&&new Date(n-5*3600000).toISOString().slice(0,16)===s?n:NaN;
 }
 const now=Date.now(),start=mode==='now'?now:parseLocal(input.start),end=parseLocal(input.end);
 if(mode!=='off'&&(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end<=now||mode==='scheduled'&&start<=now))return {ok:false,error:'Revisa las fechas y horas de Colombia. El fin debe ser posterior al inicio y a la hora actual; el inicio programado debe estar en el futuro.'};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const previous=leerMantenimiento_();
  if(String(data.revision||'')!==String(previous.updatedAt||''))return {ok:false,error:'Otro administrador cambió el mantenimiento. Consulta la configuración actual.'};
  const config={mode:mode,start:mode==='off'?'':new Date(start).toISOString(),end:mode==='off'?'':new Date(end).toISOString(),updatedAt:new Date(now).toISOString()};
  PropertiesService.getScriptProperties().setProperty('ZIMA_MAINTENANCE',JSON.stringify(config));
  registrarAuditoria_('MAINTENANCE',{usuario:context.sesion.usuario},'Modo '+mode+(mode==='off'?'':' desde '+config.start+' hasta '+config.end));
  return {ok:true,config:config,status:estadoMantenimiento_()};
 }finally{lock.releaseLock()}
}
