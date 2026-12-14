# Configuración de Certificados

El archivo `code.gs` de esta carpeta y `certisoft/certisoft/code.gs` contienen el mismo backend. Conserva las hojas y certificados históricos. Ya no ofrece funciones de planillas, TransBank ni registro IPREV.

1. Reemplaza Code.gs en el proyecto existente de Apps Script. Conserva la propiedad `ZIMA_SPREADSHEET_ID` para usar tu base actual.
2. Tu cuenta existente con usuario `admin` y perfil ADMIN/ADMINISTRADOR conserva acceso completo. También se reconoce el perfil GRAN_ADMIN y el cargo «Gran Administrador» en una cuenta ADMIN/ADMINISTRADOR. Si tu cuenta usa otro usuario y cargo, establece la propiedad de script `ZIMA_GRAN_ADMIN_USUARIO` con tu nombre de usuario antes de publicar. No se crean usuarios ni contraseñas predeterminados.
3. Actualiza la implementación existente con una nueva versión para conservar la URL configurada.
4. Actualiza también los archivos de la aplicación. El nuevo menú incluye **Usuarios y permisos** para tu gran administrador.
5. Entra como gran administrador y habilita únicamente Jefe de Recaudo, Beatriz y Soporte mediante **Configurar accesos**. Los perfiles Jefatura y Soporte requieren habilitación explícita. Otras cuentas históricas se conservan sin acceso a esta aplicación.
6. Marca los espacios de cada cuenta: Panel, Certificados, Historial o Soporte. Para Beatriz puedes habilitar Certificados e Historial. Soporte recibe lo que marques; no puede administrar usuarios. El gran administrador mantiene todos los accesos.

El servidor verifica permisos en cada solicitud. Los cambios del menú aparecen al recargar; una cuenta deshabilitada pierde acceso en la siguiente solicitud. No se eliminan hojas ni datos históricos.
