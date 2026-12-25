# Recuperación de contraseña y cierre de sesión

## Flujo

- Enviar correo desde `/recuperar-contrasena` mediante Supabase Auth. La confirmación no distingue si existe o no una cuenta.
- El correo dirige a `/restablecer-contrasena`. El formato recomendado usa un token de recuperación de un solo uso (`token_hash`); el formulario lo intercambia con Supabase mediante `verifyOtp`. También se admite el callback estándar de Supabase con tokens en el fragmento.
- La aplicación elimina las credenciales de la URL antes de montar el router y comprueba la identidad con Supabase. El formulario nunca utiliza la sesión normal. Usa un cliente efímero en memoria, sin almacenamiento persistente ni renovación automática.
- El enlace se consume al validarlo. Recargar, abandonar la pantalla o abrir directamente la ruta requiere solicitar otro correo.
- La ventana del formulario dura como máximo 10 minutos desde la emisión del JWT del flujo de recuperación, sin superar su vencimiento. Es una restricción de la interfaz, no una política adicional de expiración del JWT impuesta por el servidor. La validez del enlace de correo la controla Supabase.
- Tras guardar, se solicita cerrar todas las sesiones de la cuenta recuperada y se vuelve al login. Si no se confirma la revocación, se avisa que el cambio de contraseña sí se realizó.
- El cierre de sesión ordinario utiliza el alcance local (este navegador), con una animación bloqueante y reducción de movimiento según el sistema.

## Configuración imprescindible en el proyecto Supabase alojado

El archivo `supabase/config.toml` configura el entorno local; no actualiza automáticamente el proyecto remoto. En Authentication:

1. URL Configuration: agregar las URL permitidas exactas:
   - http://localhost:5173/restablecer-contrasena
   - http://127.0.0.1:5173/restablecer-contrasena
   - https://proyecto-build-safe.vercel.app/restablecer-contrasena
   - cualquier otro dominio de producción autorizado, con la misma ruta.
2. En la configuración de correo establecer la expiración OTP en 900 segundos (15 minutos). Esta configuración puede afectar a otros enlaces de correo, como confirmaciones de registro.
3. Establecer longitud mínima de contraseña en 8 caracteres para mantener la misma validación del registro y la recuperación.
4. En Email Templates > Reset password, opcionalmente copiar el HTML de `supabase/templates/recovery.html` para usar la verificación directa de token de un solo uso. La plantilla predeterminada también es compatible.
5. Configurar SMTP y cuotas del servicio para el entorno de producción.

No es necesaria una migración de tablas. No se modifica el vencimiento general de JWT (3600 segundos) ni se promete revocación inmediata de JWT ya emitidos.

## QA sin cuentas reales

Ejecutar `node scripts/qa-auth.mjs`. El script compila la aplicación en un directorio temporal con un proyecto ficticio e intercepta todas las peticiones en Chromium; no necesita conectarse a un servidor ni realiza solicitudes a Supabase real. Si Puppeteer no tiene Chrome instalado, definir `AUTH_QA_BROWSER` con la ruta de un navegador Chromium local.

Para validar el servicio alojado, usar una cuenta de pruebas, solicitar un correo, abrir el enlace, verificar que la sesión de recuperación no acceda al perfil, guardar una contraseña nueva y comprobar que el enlace no funciona otra vez, que la anterior contraseña ya no funciona y que la nueva permite iniciar sesión. Probar además la expiración del enlace real.
