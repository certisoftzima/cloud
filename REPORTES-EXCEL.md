# Reportes Excel — primera etapa

En el menú **Reportes Excel**, cargar un archivo `.xlsx` (máximo 20 MB). La vista lee la primera hoja en el orden del libro, incluso si no es la hoja activa. El documento ocupa el ancho disponible; los archivos locales se consultan en un panel plegable. No hay un botón de imprimir o generar PDF: la acción principal es **Guardar informe**.

## Guardado y consulta por día

Confirmar **Fecha del informe** y **Peaje**, y pulsar **Guardar informe**. La fecha se propone solo si las celdas de fecha de la primera hoja contienen una única fecha distinta, indicando la celda de origen. El peaje se propone cuando coincide un peaje del catálogo con el encabezado `PEAJE … -` de B2; en otros formatos debe seleccionarse manualmente. El nombre del archivo no se usa para inventar fecha o peaje.

Los datos se guardan en la base de Apps Script: `INFORMES_DIARIOS` contiene fecha, peaje, archivo, hoja, estado, cantidad de celdas y usuario de guardado. `INFORMES_DATOS` conserva los valores y fórmulas de origen en fragmentos JSON, sin ejecutarlos como fórmulas de Sheets. Estas hojas se crean al guardar el primer informe. Solo los informes completos aparecen como **GUARDADO**. Los reintentos de un archivo ya guardado no duplican sus datos; otro archivo para la misma fecha y peaje se rechaza sin sobrescribir.

La sección **Informes por día** lista los informes, permite filtrar por fecha y peaje y consultar todas sus celdas con referencia de origen. La consulta recupera los datos del servidor, también desde otro navegador con permiso `reportes`. Si faltan fragmentos, no se muestran datos parciales.

El archivo Excel original se conserva sin cambios en IndexedDB, separado por nombre de usuario, exclusivamente en ese navegador y origen. El archivo original y sus imágenes no se envían a Apps Script. Si se borran los datos del navegador, se pierden estas copias locales, pero no los datos ya guardados con **Guardar informe**. La huella SHA-256 evita duplicar archivos idénticos.

Los importes, textos, ceros y resultados de fórmulas proceden del archivo. No se evalúan fórmulas ni se consultan vínculos externos. Cuando una fórmula no tiene resultado guardado, la vista muestra **Sin resultado guardado** e identifica las celdas afectadas. Para incluir esos resultados, abrir, recalcular y guardar el libro desde Excel y volver a cargarlo.

Se reproducen combinaciones de celdas, tamaños, formato base, imágenes PNG/JPEG/GIF y los formatos de número y fecha compatibles. Los números se reducen visualmente cuando es necesario para no cortar dígitos. Los formatos no compatibles se muestran como valores originales y generan avisos. También se avisa sobre formato condicional, gráficos, formas y objetos antiguos que no se reproducen. La vista no equivale a una conversión nativa de Excel para cualquier libro.

No se extraen todavía campos para certificados, FOSEVI o registros diarios. Cada celda mantiene su referencia de origen para la siguiente etapa.

## Acceso y publicación

- El Gran Administrador tiene acceso completo. Para otras cuentas: **Usuarios y permisos → Configurar accesos → Cargar y consultar reportes Excel**.
- Publicar los archivos web modificados y las bibliotecas locales `assets/vendor/jszip.min.js` y `assets/vendor/exceljs.min.js`.
- Actualizar `certisoft/certisoft/code.gs` en Apps Script y crear una nueva versión en la implementación existente para que acepte y devuelva el permiso `reportes`.

## Verificación

Ejecutar `node test-reportes-excel.cjs "ruta/al/Excel-de-Fragua.xlsx"` desde esta carpeta. La prueba usa el libro facilitado por el usuario; comprueba valores originales de todas las celdas importadas, resultados de fórmulas, imágenes, persistencia, duplicados, copia original byte por byte, caché ausente, propuesta de fecha y peaje, guardado y consulta diaria con API simulada y diseño móvil. `node test-informes-diarios.cjs` verifica la implementación real del servidor con Sheets simulado: permisos, duplicados, fragmentos y recuperación íntegra. `node test-ajustes-permisos.cjs` verifica perfiles y permisos.
