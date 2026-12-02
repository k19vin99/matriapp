# Matriapp — Kevin & Damaris

Aplicación web de invitación de matrimonio construida con React, Vite y Supabase.

## Estado de esta versión

Esta versión conecta la aplicación con el proyecto Supabase existente:

- Inicio de sesión de administración con Supabase Auth y validación de `public.wedding_admins`.
- Invitaciones, códigos, grupos, integrantes, eventos asignados y cupos guardados en PostgreSQL.
- Acceso público por código mediante una Supabase Edge Function; no se habilita lectura pública directa de las tablas de invitados.
- Confirmaciones RSVP y alta de integrantes adicionales validadas en funciones SQL privadas al rol de servicio, con límite de intentos por IP.
- Dedicatorias guardadas en PostgreSQL; fotografías adjuntas en Supabase Storage.
- Nuestra historia, tema visual y fotografías de portada/invitación guardados en Supabase.
- Preparativos y novedades compartidos desde PostgreSQL.
- Sincronización Realtime para contenido público y administración.
- RLS activo y permisos de Storage restringidos para administración, con una ruta pública limitada para fotos adjuntas a dedicatorias.

La Edge Function `invitation-access` está desplegada y activa en el proyecto Supabase `zsldebginoashbgjmoff`. Las funciones de invitaciones no son ejecutables directamente por visitantes ni por usuarios autenticados; la Edge Function mantiene la clave secreta solo en el servidor. Las cuentas `kevincespedes82@gmail.com` y `ddiazcabezas@gmail.com` ya están registradas como administradoras.

## Requisitos

- Node.js 22 o 24 LTS recomendado.
- npm.

## Configuración local

1. Copia `.env.example` como `.env.local` en la raíz del proyecto.
2. Completa la clave pública (publishable) de Supabase:

```env
VITE_SUPABASE_URL=https://zsldebginoashbgjmoff.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=PEGA_AQUI_TU_CLAVE_PUBLISHABLE
```

La clave publishable/anon es apta para el navegador cuando RLS está correctamente configurado. **Nunca uses `service_role` ni una secret key en variables `VITE_*`.** No subas `.env.local` a GitHub.

3. Instala dependencias y ejecuta:

```bash
npm ci
npm run dev
```

## Despliegue en Vercel

En el proyecto Vercel conectado al repositorio configura estas variables para Production, Preview y Development:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Luego sube los cambios a la rama conectada a Vercel. El despliegue se ejecutará automáticamente si la integración Git está habilitada.

## Notas importantes

- Este paquete está preparado para continuar sobre el proyecto Supabase ya configurado. La base de tablas y políticas ya existe en ese proyecto; no vuelvas a ejecutar la migración inicial manualmente sobre una base que ya tenga las tablas creadas.
- Las migraciones están incluidas como historial de referencia. Vercel no ejecuta migraciones SQL al desplegar; el esquema/RPCs de este proyecto ya fueron aplicados en Supabase. Si vas a usar Supabase CLI sobre el proyecto existente, primero hay que reconciliar el historial de migraciones remoto.
- Los códigos nuevos tienen 8 caracteres aleatorios. La Edge Function aplica límite de intentos por IP a la consulta, RSVP y alta de integrantes.
- Antes de enviar invitaciones reales, prueba el flujo completo con un grupo de prueba: crear invitación, asignar civil/parcela, validar el código, confirmar asistencia y revisar el resultado desde las dos cuentas administradoras.
- La ruta de fotos adjuntas a dedicatorias permite únicamente archivos de imagen en `wedding-photos/dedications/`; las fotos del sitio se suben solo con una sesión administradora.
