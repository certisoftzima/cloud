# Corrección de cierres durante el trabajo

El control anterior escuchaba pocos eventos y los escuchaba durante la propagación normal. Podía omitir el desplazamiento en contenedores internos y eventos detenidos por controles de la página. Además, cualquier respuesta `ok:false` a la validación se trataba como una sesión inválida, y una pestaña antigua podía borrar una nueva sesión del almacenamiento compartido.

El control ahora captura movimiento del puntero, pulsaciones, escritura, rueda y desplazamiento interno y táctil. Conserva una marca en memoria y comparte la actividad entre pestañas con escrituras limitadas. Mientras existe actividad reciente, valida la sesión cada 45 segundos. Una falta de red o un fallo genérico del servicio muestra un aviso recuperable y conserva el trabajo en pantalla. Una sesión explícitamente expirada o una cuenta revocada siguen requiriendo un nuevo ingreso.

Se mantiene el límite de cinco minutos de inactividad real. A los cuatro minutos y medio aparece un aviso con el botón «Seguir trabajando». El login muestra la razón si finalmente se cierra la sesión. Si otra pestaña ya inició una sesión nueva, la pestaña antigua recarga para validarla y no borra sus credenciales.

Publicar `certificados-accesos.js`, `login.js` y los HTML con las nuevas referencias de caché. Esta corrección no requiere modificar Apps Script ni sus tiempos de sesión. No se publicaron archivos externos desde esta sesión.

Validación: `npm test` pasa 21 pruebas. La nueva prueba ejecuta el código real del control con reloj simulado: doce minutos de actividad, desplazamiento interno, aviso y continuación, fallos transitorios, caducidad confirmada y protección entre pestañas. `node ../tmp/sesion/browser.cjs` comprueba en Chrome con servidor simulado trabajo por más de cinco minutos simulados, validación periódica, recuperación de un fallo temporal, aviso previo, continuación y explicación en el login al agotar el tiempo.
