# Cambios del 15 de diciembre de 2026

Los reportes diario, mensual y anual aparecen bajo Reportes Excel al guardar los periodos habilitados en Edición de reportes. Consultan certificados aprobados de los peajes autorizados y suman sus detalles por fecha de recaudo; los certificados anulados no participan. Se muestran consecutivos de origen, Transbank, FOSEVI/IPREV y total. Los datos sin desglose diario válido se advierten y no se distribuyen artificialmente entre fechas. Por turno queda deshabilitado porque los certificados actuales no identifican turnos.

Los ingresos manuales de Transbank y FOSEVI continúan disponibles. No se ha implementado extracción automática de Transbank desde Excel.

La auditoría de valores requiere una cuenta de administración con permiso de auditoría o gran administrador. Incluye tarifas, ingresos, emisión, corrección y anulación de certificados y guardado de Excel. Consulta como máximo las últimas 1000 filas del registro antes de filtrar los movimientos. La auditoría y los consolidados ofrecen impresión A4 horizontal para Guardar como PDF en el navegador.

## Acceso

- El contenido permanece oculto hasta validar sesión y permisos en el servidor.
- Cierre local tras 5 minutos sin interacción, compartido entre pestañas; regreso al login. El navegador no permite garantizar el cierre de pestañas abiertas por el usuario.
- El servidor rechaza tokens que no registran actividad durante 5 minutos. Cada operación vuelve a validar la cuenta y sus permisos actuales.
- Una sesión activa por cuenta: un nuevo ingreso invalida la anterior. Cerrar sesión revoca el token en el servidor cuando la petición se completa.
- Cinco intentos fallidos bloquean la cuenta durante 30 minutos. Cada nueva serie fallida después del bloqueo duplica el plazo hasta 16 horas; una contraseña correcta después del desbloqueo reinicia el contador. La renovación de contraseña usa el mismo bloqueo.
- Contraseñas nuevas y cambios requieren 12 caracteres. Las contraseñas existentes mantienen compatibilidad.
- Login y escrituras requieren POST; se eliminó el acceso alternativo que enviaba usuario y contraseña en la URL.

## Activación y validación

Actualizar la implementación de Apps Script con este `code.gs` y una nueva versión, además de publicar los archivos web modificados y nuevos. Los cambios locales no actualizan automáticamente el servidor publicado. Las sesiones anteriores se invalidan al carecer de la nueva marca de actividad y de la sesión activa por cuenta.

Pruebas que pasan: `test-seguridad-consolidados.cjs`, `test-ajustes-permisos.cjs` y `test-informes-diarios.cjs`. La prueba nueva cubre importes en cambio de mes, exclusión de anulados, falta de detalle, bloqueo progresivo y compartido con renovación, expiración y revocación de tokens, sesión única, exclusión de no administradores, periodos deshabilitados, ausencia de sesión y sintaxis de scripts HTML.

La batería general aún presenta fallos en otras pruebas: simulaciones incompletas de DOM/Apps Script, expectativas de cinco permisos frente a los diez actuales, funciones de resumen ausentes y expectativas de formato. La prueba de Excel necesita una ruta a un archivo de muestra. No se ejecutaron pruebas de intrusión contra el servidor publicado ni una validación visual en navegador.

## Ajuste de navegación y carga

Los consolidados se muestran como submenús de Reportes Excel, separados de las opciones administrativas del Panel. Requieren permiso de Reportes Excel y un periodo habilitado en Edición de reportes. El enlace activo distingue día, mes y año. Los desplegables del Panel y Reportes Excel funcionan de forma independiente.

Las páginas protegidas muestran un indicador de carga desde el HTML inicial mientras el contenido permanece oculto hasta confirmar el acceso. Las lecturas entre dominios utilizan directamente la vía JSONP existente, evitando esperar primero al fallo de una consulta fetch. El primer acceso a un consolidado obtiene identidad, permisos y certificados en una sola consulta; los certificados no se copian al almacenamiento de sesión. El tiempo de espera de lectura es de 15 segundos antes de ofrecer un error visible y reintento.

Los filtros incluyen fecha, mes o año según el reporte, navegación al periodo anterior/siguiente y selección de peaje. Los cambios se reflejan sobre los datos consultados sin nuevas peticiones. Actualizar datos vuelve a consultar la base central. El diseño incluye totales destacados, cantidad de certificados, estados vacíos y mensajes de error; ante un fallo de actualización se limpian los totales anteriores.

También pasan `test-certificados-conexion.cjs` y `test-consolidado-vista.cjs`, con simulaciones de navegación, permisos, consulta única, filtros y errores. No hubo navegador disponible para comprobar visualmente el diseño. Publicar también los nuevos estilos `acceso-carga.css` y `consolidado-certificados.css`, los HTML, los JavaScript modificados y la nueva implementación de `code.gs`.

## Límites de esta revisión

Presentación del Dashboard: el menú se dibuja inmediatamente a partir de los permisos guardados de la sesión y se vuelve a verificar con el servidor antes de habilitar acciones y cargar datos. Los selectores de año/mes se inicializan antes de esa espera. Se retiró el spinner del gráfico y el gran contenedor vacío inicial; se usa una tarjeta de resumen compacta sin importes ficticios. El Dashboard consulta ahora mediante `ZimaAccess.api`, con la recuperación común. Si falla una actualización, conserva la última vista confirmada; si falla la primera consulta, ofrece un botón de consulta dentro del resumen, sin sustituir la página. La librería de iconos se carga con defer y el botón de salir tiene SVG propio. `test-dashboard-presentacion.cjs` verifica los estados inicial, autenticado, vacío y sin conexión.

Corrección de conexión: las consultas disponen de 25 segundos por intento y un reintento automático ante errores de transporte; las respuestas de acceso denegado no se reintentan. Consultas idénticas simultáneas comparten la petición. Los guardados tienen 45 segundos y nunca se reenvían automáticamente. Si ambos intentos de lectura fallan, se mantiene la estructura de la página con las acciones protegidas inactivas y un aviso local de reconexión, en lugar de sustituir toda la pantalla. Se eliminaron preparaciones de esquema durante las lecturas de usuarios y certificados, la doble validación del consolidado y aperturas repetidas de la misma hoja dentro de una ejecución. No se cachean permisos entre solicitudes. Una consulta JSONP pública sin token respondió en aproximadamente 2,6 segundos; no valida el rendimiento de una sesión autenticada. Publicar el código Apps Script y los HTML/JavaScript actualizados para aplicar la corrección.

Actualización de organización: se retiró la pantalla «Preparando tu espacio». Con un token presente se muestra la estructura estática de la página; las acciones permanecen inactivas y los datos protegidos esperan la validación del servidor. Sin token se regresa al login. Todos los submenús empiezan cerrados, incluso al abrir una página hija. Las configuraciones de reportes/FOSEVI y los accesos a Transbank/auditoría están en Usuarios y permisos, separados de la administración de cuentas. Los permisos delegados permiten entrar a sus herramientas, pero no consultar ni modificar usuarios. El Panel no tiene nuevas secciones hasta que se elijan las opciones propuestas.

No hay licencias en este sistema. Estos cambios reducen intentos automatizados y sesiones abandonadas; no garantizan impedir toda suplantación. El almacenamiento de contraseñas conserva el esquema existente SHA-256 y compatibilidad con registros antiguos; una migración a un proveedor de identidad con MFA y derivación de contraseñas robusta queda pendiente. Los tokens siguen siendo credenciales portadoras almacenadas en el navegador: quien robe un token válido puede usarlo hasta su revocación o expiración. Una sesión única no equivale a vincular el token a un dispositivo.
