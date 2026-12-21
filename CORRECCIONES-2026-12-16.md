# Correcciones del 16 de diciembre de 2026

- Los submenús empiezan cerrados al entrar a una página hija y conservan la marca de página activa.
- La exportación Excel recibe correctamente el contexto global para consultar el catálogo de peajes. Conserva el logo de B2 aunque su anclaje tenga desplazamientos fraccionarios.
- Se corrigieron los caracteres dañados del login y sus mensajes de contraseña.
- Se actualizaron las simulaciones de Apps Script, los diez permisos y las expectativas de carga del panel. Las pruebas de las funciones retiradas de planillas se sustituyeron por validaciones de certificados manuales, límites de fechas, cruces entre certificados aprobados y aislamiento por peajes autorizados.
- `npm test` ejecuta las 17 pruebas locales y devuelve un código de error si alguna falla. Las 17 pasan. También se comprobó la sintaxis de 99 scripts externos e integrados en HTML.

La integración de importación Excel en navegador requiere un archivo de muestra y se ejecuta por separado con `node test-reportes-excel.cjs "ruta/al/archivo.xlsx"`. No se ejecutó esa integración, no se validó visualmente la aplicación ni se publicó una actualización del servidor o del instalador en esta revisión.
