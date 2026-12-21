# Versión aniversario de SftSoftware

Diseño del login y la carga inspirado en las dos referencias aportadas: azul profundo, cintas doradas, primer aniversario y las marcas NubeFarma POS, NubeTienda POS, Farma POS, Zima360 y Certisoft. La composición está construida con HTML, CSS y SVG locales; los formularios conservan sus controles y mensajes. Los iconos del tema no requieren descargar una fuente externa. La carga es indeterminada mientras se valida el acceso, sin inventar porcentajes.

## Configuración y vista previa

En **Usuarios y permisos → Versión aniversario**, el gran administrador puede:

- Habilitar o desactivar el diseño.
- Elegir el inicio, desde el 20 de diciembre de 2026.
- Elegir una fecha opcional para regresar al diseño habitual. El regreso ocurre a las 00:00 de esa fecha.
- Abrir la vista previa y alternar entre Login y Pantalla de carga sin guardar ni activar el diseño para otros usuarios.

La configuración inicial está habilitada y programada para **20 de diciembre de 2026 a las 00:00 de Colombia (UTC−05:00)**, sin fecha de fin. Antes de esa fecha se conserva el diseño habitual. El servidor devuelve su hora para evaluar el periodo; las páginas abiertas programan también el cambio al cruzar la fecha. El diseño normal se conserva al desactivar el tema.

`login.html?vista=aniversario` abre la vista previa visual. Ese parámetro solo cambia la presentación: no concede sesión ni permisos. El control administrativo se muestra tras validar al gran administrador, y el servidor vuelve a comprobar ese privilegio antes de leer o guardar la configuración administrativa. La lectura pública `temaaniversario` solo devuelve el estado y las fechas del tema.

La propiedad de script `ZIMA_ANNIVERSARY_THEME` guarda la configuración. Las modificaciones se registran en auditoría y pueden aparecer durante 15 minutos en las notificaciones del gran administrador.

## Publicación

Publicar el backend actualizado y los archivos de la aplicación, incluidos `aniversario.js`, `aniversario.css`, `aniversario-admin.js`, `aniversario-admin.css`, `img/sft-anniversary-wordmark.svg` e `img/sft-first-anniversary.svg`, además de `login.html` y `usuarios.html`. Los dos `code.gs` incluyen las nuevas funciones. No se publicó una implementación externa en esta sesión.

## Validación

`npm test`: 20 pruebas correctas. Incluyen límites de fecha en Colombia, desactivación, fecha de fin, persistencia y rechazo de escrituras sin privilegios. La batería existente de login, contraseñas y permisos sigue pasando.

`node ../tmp/aniversario/browser.cjs`: Chrome con servidor simulado. Comprueba login y carga en escritorio y móvil, ausencia de desbordes, iconos locales, recuperación tras credenciales incorrectas, vista previa sin escrituras, diseño normal desactivado, guardado del gran administrador y ausencia de controles para una cuenta delegada.

Capturas en `../tmp/aniversario/`: `login-desktop.png`, `login-mobile.png`, `loading-desktop.png`, `loading-mobile.png` y `admin.png`.
