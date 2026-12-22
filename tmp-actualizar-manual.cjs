const fs=require('fs'),vm=require('vm');const p='manual-documento.cjs';let s=fs.readFileSync(p,'utf8');const start=s.indexOf('const chapters='),end=s.indexOf('const esc=');const chapters=vm.runInNewContext(s.slice(start,end)+'\nchapters');
chapters.splice(2,2,
['Pantalla de certificados y menu','03-certificado','Requiere permiso para generar certificados y peajes asignados.',[
'Abre Certificados. La pantalla aprovecha todo el ancho y mantiene el menu lateral oculto para facilitar el trabajo.',
'Pulsa Menu en la barra superior cuando necesites entrar a Panel, Historial, Mi perfil u otro apartado autorizado. Cierralo con la X, con Escape o haciendo clic fuera.',
'En la barra superior aparecen la foto y el nombre de tu perfil, las notificaciones y el boton de salida. Para cambiar la foto, entra a Mi perfil, elige la imagen y guarda.',
'Usa Informes Excel para cargar los recaudos y Verificacion Transbank para cargar el PDF. La tabla Recaudos a certificar permite revisar los importes y completar las fechas de abono.',
'Comprueba los resumenes de efectivo, FOSEVI, total y estado. En movil, los bloques se muestran uno debajo del otro y las tablas se desplazan horizontalmente.'
],'El menu oculto conserva los accesos de la cuenta. Los datos del ejemplo son demostrativos.'],
['Cargar varios informes Excel','03a-informes','Prepara archivos .xlsx del formato de recaudo diario de los peajes.',[
'En Informes Excel, pulsa Elegir archivos. Selecciona varios Excel usando Ctrl o Mayus. Tambien puedes agregar archivos en otra seleccion sin quitar el lote anterior.',
'El sistema lee de la primera hoja el peaje y la fecha del encabezado, junto con Total efectivo entregado a la transportadora de valores y Fondo de Seguridad Vial. No necesitas seleccionar columnas.',
'Cada archivo debe pesar 20 MB o menos. El peaje debe estar autorizado para tu cuenta. El lote admite un periodo de hasta tres dias consecutivos.',
'El sistema agrupa los archivos por fecha y peaje. Si hay un archivo repetido para la misma fecha y peaje, un formato no reconocido o un rango demasiado largo, aparece un aviso y la seleccion nueva no se incorpora.',
'Abre Ver archivos cargados para consultar los nombres, fechas, peajes e importes del lote. Para reemplazar el lote, pulsa Quitar lote y vuelve a cargar los archivos.',
'Revisa Recaudos a certificar. Se prepara una fila por cada dia y peaje seleccionado; las combinaciones sin informe deben revisarse y completarse antes de generar.',
'Completa la Fecha de abono de cada fila. Verifica la cuenta bancaria y los importes, incluido el cero cuando corresponda. El total del certificado es efectivo entregado mas FOSEVI.'
],'Las formulas del Excel necesitan tener su resultado guardado. Si no se encuentra un importe unico, abre el archivo en Excel, guardalo y vuelve a cargarlo. Los archivos se leen en el equipo.'],
['Verificar el PDF de Transbank','03b-verificacion','La comparacion usa solamente efectivo entregado, sin sumar FOSEVI.',[
'En Verificacion Transbank, selecciona el certificado PDF correspondiente al periodo y a los peajes que vas a certificar.',
'El PDF debe tener texto seleccionable, pesar 10 MB o menos y no superar 30 paginas. El lector actual reconoce el informe Entradas diarias por cliente de Bancolombia / Autopistas del Nordeste.',
'Espera la lectura. La tabla presenta el efectivo a certificar, el importe del PDF y la diferencia por peaje. La ultima fila muestra el total general.',
'La diferencia se calcula como importe del PDF menos efectivo de la tabla de recaudos. Un importe negativo significa que el PDF reporta menos efectivo.',
'Comprueba cada peaje aunque la diferencia general sea cero: diferencias opuestas pueden compensarse en el total. El PDF consolida por peaje y no demuestra el detalle de cada dia.',
'Si los importes coinciden, aparece el mensaje de coincidencia. Si hay diferencias de importes, fechas o peajes, aparece una advertencia breve. Las novedades internas del PDF no se despliegan.',
'Cada cambio en los valores de recaudo vuelve a calcular la comparacion. Si el PDF no es legible o no se reconoce el formato, revisa el archivo antes de volver a cargarlo.'
],'El PDF verifica el efectivo. FOSEVI se conserva por separado para el total del certificado. La fecha de abono se completa manualmente.'],
['Generar con o sin diferencias','03c-advertencia','Completa los recaudos y carga un PDF legible antes de generar.',[
'Revisa las fechas de abono, los importes y las cuentas de todas las filas. Si hay datos incompletos, el boton permanece deshabilitado.',
'Si el PDF coincide, pulsa Generar certificado. Si existen diferencias, el boton indica Generar con diferencias.',
'Al generar con diferencias, se abre una ventana de advertencia que muestra efectivo a certificar, certificado Transbank y diferencia total. Revisa tambien el detalle por peaje de la pantalla.',
'Pulsa Volver a revisar si necesitas corregir. Tambien puedes cancelar con Escape o haciendo clic fuera de la ventana; no se genera el certificado.',
'Si corresponde continuar con los valores ingresados, pulsa Generar con diferencias en la ventana. El sistema usa los importes de la tabla Recaudos a certificar, sin sustituirlos por los del PDF.',
'Espera la confirmacion del guardado. El certificado se guarda APROBADO y se inicia la descarga del Excel. El formulario se limpia para preparar uno nuevo.',
'Comprueba el consecutivo y los valores del Excel. Si se guardo pero fallo la descarga, abre Historial y descarga el registro; no generes otro para recuperar el archivo.'
],'La advertencia permite continuar de forma consciente; no corrige diferencias automaticamente. No se puede duplicar un periodo ya certificado y aprobado para el mismo peaje.']
);
chapters[0][3][4]='Comprueba tu nombre, foto y apartados disponibles. El menu depende de los permisos; en Certificados se abre desde el boton Menu de la barra superior.';
const profile=chapters.find(c=>c[1]==='14-perfil');profile[3][4]='Verifica que tu nombre y tu foto guardada aparezcan en el perfil, el menu y la cabecera de Certificados. Si la vista sigue anterior, recarga con Ctrl + F5.';
const troubleshooting=chapters[chapters.length-1];troubleshooting[3]=troubleshooting[3].map(x=>x.startsWith('Generar certificado no se activa:')?'Generar certificado no se activa: completa fecha de abono e importes en todas las filas, usa un rango de uno a tres dias y carga un PDF de Transbank legible. Las diferencias permiten continuar mediante una advertencia.':x);troubleshooting[3].splice(-1,0,'Excel duplicado o fuera de rango: revisa Ver archivos cargados. No se admite mas de un informe por fecha y peaje ni un intervalo mayor de tres dias. Usa Quitar lote para reemplazarlo.','No se reconoce el PDF: verifica que sea un informe compatible y tenga texto seleccionable. Un PDF escaneado no completa la comparacion.','Foto de perfil anterior o cambios de pantalla sin verse: recarga con Ctrl + F5. Si persiste, revisa la foto guardada en Mi perfil.');
s=s.slice(0,start)+'const chapters='+JSON.stringify(chapters,null,2)+';\n'+s.slice(end);
s=s.replace('21 de diciembre de 2026','22 de diciembre de 2026');
s=s.replace('figure img{max-height:79mm;max-width:100%}','figure img{max-height:65mm;max-width:100%}');
fs.writeFileSync(p,s);
