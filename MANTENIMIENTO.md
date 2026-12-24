Control de mantenimiento
=======================

Publicación
-----------
1. Actualizar code.gs en el proyecto de Google Apps Script conectado al sistema.
2. Crear una nueva versión de la implementación web existente, conservando su URL.
3. Publicar los HTML actualizados y los archivos mantenimiento-sistema.js y mantenimiento-admin.js junto con los estilos e imágenes existentes.
4. Recargar con Ctrl + F5. El mantenimiento está desactivado por defecto.

Uso y prueba
------------
1. Ingresar como Gran Administrador y abrir Configuración de sistema → Mantenimiento del sistema.
2. Usar Ver página de mantenimiento para revisar el diseño sin bloquear a los usuarios.
3. Para probar el bloqueo, seleccionar Activar ahora y un fin cercano, por ejemplo dentro de dos minutos. Guardar mantenimiento.
4. Abrir el sitio en una ventana privada, o desde otra cuenta que no sea Gran Administrador. Las páginas redirigen a mantenimiento y la API rechaza sus consultas y guardados.
5. Pulsar ¿Necesitas ayuda? para abrir las instrucciones y consultar nuevamente el estado.
6. Al llegar la hora final, el servidor deja de bloquear las operaciones y la página de mantenimiento vuelve al inicio. Las ventanas abiertas consultan cada 15 segundos mientras tienen conexión.
7. El Gran Administrador puede entrar desde Acceso del Gran Administrador en la página de mantenimiento y desactivarlo desde Configuración de sistema antes de la hora final.

Programación
------------
Seleccionar Programar fecha y hora, indicar inicio y fin en hora de Colombia (UTC−5) y guardar. La activación se calcula en el servidor; no depende de dejar abierta la pantalla del administrador. El fin es obligatorio para permitir la reapertura automática.

Las pestañas que cargaron una versión anterior del sistema necesitan recargarse para incorporar la redirección nueva. La API actualizada bloquea igualmente sus consultas y guardados durante el mantenimiento. La consulta pública de estado no revela registros operativos. Una falla de Internet se informa en la ayuda; no se presenta como confirmación de mantenimiento activo.

Pruebas locales desde la raíz del proyecto: `node certisoft/certisoft/test-mantenimiento.cjs` y `node tmp/probar-mantenimiento-navegador.cjs`.
