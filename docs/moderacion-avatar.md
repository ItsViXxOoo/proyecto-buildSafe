# Fotos de perfil

La función `moderar-avatar` recibe un recorte cuadrado JPG de una sesión autenticada. Vuelve a decodificar y exportar la imagen sin metadatos, limita la frecuencia de subida y guarda la foto. Por ahora, la revisión de contenido está desactivada y la subida no consulta a Google Cloud.

Para probar localmente, iniciá Supabase con la migración de avatares aplicada y ejecutá `supabase functions serve moderar-avatar`. El cliente web debe apuntar a Supabase local.

Para volver a activar SafeSearch, habilitá Cloud Vision y la facturación en Google Cloud. Configurá `VISION_API_KEY` y `REVISAR_CONTENIDO_AVATAR=true` como secretos de la función. Se revisarán las fotos nuevas. Si falla el proveedor o la foto no supera el filtro, se conserva la anterior.

## Comprobación del despliegue

Una solicitud `OPTIONS` a `/functions/v1/moderar-avatar` permite comprobar el estado sin enviar una imagen. El encabezado `X-Avatar-Revision` indica `disabled` si la subida funciona sin SafeSearch, `configured` si se revisa el contenido, o `unconfigured` si falta una credencial.

Referencias

- [SafeSearch de Cloud Vision](https://docs.cloud.google.com/vision/docs/detecting-safe-search)
- [Secretos de Edge Functions](https://supabase.com/docs/guides/functions/secrets)
