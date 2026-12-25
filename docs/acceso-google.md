# Acceso con Google

Los botones de inicio de sesión y registro usan el mismo flujo OAuth con PKCE. Supabase vincula las identidades de correo y Google cuando el correo verificado coincide. El índice único de `auth.users` ya protege el correo de las cuentas normales. No hay una tabla de usuarios adicional ni un paso manual para vincular cuentas.

## Google Cloud

Configurá la pantalla de consentimiento en el proyecto BuildSafe con el correo de soporte que quieras mostrar a los usuarios. Creá un cliente OAuth de tipo **Aplicación web**. Registrá los orígenes del entorno que usás, como `http://localhost:5173` y `https://proyecto-build-safe.vercel.app`.

Agregá esta URI de redirección autorizada en el cliente OAuth.

```text
https://svhtsrhfnilctqgrimaz.supabase.co/auth/v1/callback
```

## Supabase

Activá Google en [Proveedores de autenticación](https://supabase.com/dashboard/project/svhtsrhfnilctqgrimaz/auth/providers), completá el Client ID y el Client Secret de Google y guardá. El secreto va en ese formulario.

En [Configuración de URL](https://supabase.com/dashboard/project/svhtsrhfnilctqgrimaz/auth/url-configuration), agregá las rutas de retorno de los entornos que uses, preservando las rutas de recuperación de contraseña.

```text
http://localhost:5173/auth/google
http://127.0.0.1:5173/auth/google
https://proyecto-build-safe.vercel.app/auth/google
```

Probá con un correo que ya tenga una cuenta confirmada y con otro correo nuevo. Si Google mantiene la app en modo de prueba, usá un correo admitido en la configuración de público de Google Cloud.

- [Acceso con Google en Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- [Vinculación de identidades](https://supabase.com/docs/guides/auth/auth-identity-linking)
