# Notificaciones de actividad

La campana del banner, junto al perfil, abre una lista de cambios de los últimos 15 minutos. Los avisos caducan desde el momento del cambio, incluso al recargar o cambiar de página. La interfaz usa el reloj del servidor y programa el retiro local del siguiente aviso. Consulta cada minuto, al abrir la ventana, al volver a la aplicación y después de una escritura confirmada.

Incluye creación, corrección y anulación de certificados; creación de usuarios y cambios de permisos; configuración de reportes y peajes; tarifas FOSEVI; valores diarios; y guardado de reportes Excel. Solo aparecen acciones confirmadas y registradas en auditoría. No se borra la auditoría histórica al caducar el aviso.

El endpoint `notificaciones` requiere sesión y consulta los permisos actuales. Los certificados, valores e informes se filtran también por peajes autorizados. Las cuentas delegadas no reciben avisos administrativos de usuarios. La respuesta omite detalles financieros, correo del registro y texto libre de auditoría. Los nuevos registros añaden el contexto del peaje en la columna H de AUDITORIA, conservando las siete columnas existentes. Los eventos históricos sin ese contexto solo se muestran al gran administrador.

Publicar el backend actualizado y los archivos web, incluidos `notificaciones.js` y `notificaciones.css`. Los dos archivos `code.gs` del proyecto incluyen el endpoint. Las referencias a los scripts compartidos cambian de versión para renovar la caché. No se ha publicado la implementación desde esta sesión.

Validación: `npm test` pasa 19 pruebas. `node ../tmp/notificaciones/browser.cjs` comprueba con Chrome y servidor simulado la posición junto al perfil, caducidad, cierre con Escape, foco, contraste y presentación en escritorio y móvil. Capturas en `../tmp/notificaciones/desktop.png` y `mobile.png`.
