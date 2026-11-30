# Kevin & Damaris — Aplicación de matrimonio

Prototipo navegable con acceso por código, invitaciones asignadas por administración, confirmación grupal de una sola vez, cuenta regresiva y dedicatorias.

## Requisitos
- Node.js 20.19+ o 22.12+
- npm

## Ejecutar localmente
```bash
npm install
npm run dev
```
Abre la URL que muestra Vite (normalmente http://localhost:5173).

## Qué puedes probar
- Panel **Invitados**: crear una invitación por pareja, familia o persona; asignar eventos y cupos.
- La página inicial solicita únicamente el código de invitación.
- Entrar con los códigos de demostración: `KD-00025`, `KD-00026`, `KD-00027`, `KD-00028`.
- La invitación muestra solamente los eventos y personas que fueron asignados desde administración.
- El invitado responde una sola vez por el grupo: **Confirmar asistencia** o **No asistiré**. Esa respuesta se aplica a los integrantes y eventos de esa invitación.
- **Novedades**: publicar y borrar publicaciones desde el panel.
- **Home**: cuenta regresiva en vivo por evento y cards de Invitación, Dedicatorias y Nuestra Historia. Los invitados al civil ven las dos cuentas regresivas; los invitados solo a la ceremonia ven únicamente esa cuenta regresiva.
- **Eventos**: civil a las 12:00 en Registro Civil La Granja, Combarbalá 536; ceremonia a las 14:30 en El Cerrillo Parcela 210 Lote A2. Cada evento tiene un botón para abrir su ubicación en Google Maps.
- **Dedicatorias**: los invitados pueden enviar mensajes y adjuntar una fotografía cuando Kevin o Damaris habiliten la sección. Los mensajes recibidos solo aparecen en la vista de administración.
- **Nuestra historia**: Kevin y Damaris pueden editar el texto y agregar una fotografía desde la vista de administración. Cada sección tiene un botón para volver al home.
- **Diseño móvil**: menú desplegable desde el botón de la izquierda para acceder a las secciones desde el teléfono.

Los cambios de esta demo se guardan en el almacenamiento local del navegador (localStorage). Para reiniciar los datos de prueba, borra los datos del sitio en el navegador o ejecuta `localStorage.clear()` en la consola.

## Estado de Supabase
Este ZIP incluye `supabase/migrations/202611300001_wedding_invitations.sql` como base del esquema de invitaciones. **La interfaz de esta versión es una demo local y todavía no persiste en Supabase**. No agregues credenciales ni publiques datos reales hasta implementar las políticas RLS, las funciones transaccionales y los endpoints de validación de tokens.

Para conectar el backend en una siguiente iteración:
1. Crea un proyecto Supabase.
2. Revisa y ejecuta la migración en SQL Editor (preferiblemente en un proyecto de prueba).
3. Completa `.env` a partir de `.env.example` con URL y publishable key.
4. Implementa Auth para administradores y un endpoint seguro para resolver tokens privados de invitados.
5. Añade políticas RLS y pruebas de aislamiento antes de desplegar.

## Despliegue en Vercel
1. Sube este proyecto a un repositorio Git.
2. Importa el repositorio en Vercel.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Despliega. Para la demo no necesitas variables de entorno.

## Datos del matrimonio
- Matrimonio civil: 15 de enero de 2027, 12:00 horas. Registro Civil La Granja, Combarbalá 536. [Ver ubicación](https://maps.app.goo.gl/GtuRAnnFa8vmtgg97).
- Ceremonia: 15 de enero de 2027, 14:30 horas. El Cerrillo Parcela 210 Lote A2. [Ver ubicación](https://maps.app.goo.gl/NLxP5nXCvSooGMYG7).


## Acceso de administración (prototipo local)

Desde el botón **KD / Administración** abre el acceso privado. Hay dos usuarios de demostración:

- Usuario: `kevin`
- Usuario: `damaris`
- Contraseña compartida: `ValentinoGaspar2017`

Solo después de iniciar sesión se muestra el panel con la lista de invitados, creación y eliminación de invitaciones, estadísticas y selector de paletas. Las paletas disponibles son Champagne clásico, Rosa empolvado, Verde salvia, Burdeos elegante y Azul noche y dorado. La selección queda guardada en el navegador.

**Seguridad:** este inicio de sesión es únicamente una protección visual para probar el prototipo. Las credenciales están en el código del navegador y no deben usarse así en una web pública. Antes de publicar el sitio, hay que conectar usuarios reales con Supabase Auth y proteger los datos con políticas RLS; así la lista de invitados y la configuración solo estarán disponibles para Kevin y Damaris.

## Gestión de integrantes de una invitación

Al crear o editar una invitación, completa el campo **Invitados** con el nombre de cada persona, uno por línea. Todos esos nombres se mostrarán al ingresar con el código de la invitación. El nombre del grupo puede ser, por ejemplo, `Invitado / Pareja`; el nombre del grupo es solo una referencia administrativa y no reemplaza la lista de personas invitadas.
