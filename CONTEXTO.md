# Contexto: profesionales y tablero (decidido el 13/12/2026)

## Qué hay
- `/profesionales`: el cliente pide un turno; llega por WhatsApp a Alejandro y queda guardado.
- `/admin`: tablero privado de trabajos y profesionales. Entra solo quien figure en `rs_admins`.
- `sql/turnos.sql`: tablas `rs_*`, permisos y las dos funciones que puede usar el público.

## La base de datos es la de MiQuipu
Las tablas `rs_*` viven en el proyecto Supabase **quipu** (`bgjwxlfopuaebuqciaes`).

Por qué: el proyecto `reparaciones-hogar` está pausado y el plan gratis permite dos proyectos
activos, ocupados por MiQuipu y Selah Vida, que están en uso. Las otras opciones eran pausar
Selah Vida (su app dejaba de funcionar) o pagar. Alejandro eligió compartir la de MiQuipu.

Consecuencias:
- No tocar tablas sin prefijo `rs_` desde este sitio.
- El usuario administrador es la cuenta de Alejandro que ya existía en ese proyecto; cambiar su
  contraseña la cambia para los dos usos.
- Lo que se haga sobre ese proyecto (pausa, borrado, respaldo) afecta a los dos sitios.
- Para separarlos más adelante: crear un proyecto propio, correr `sql/turnos.sql`, copiar las
  filas `rs_*` y cambiar la dirección y la clave pública en `src/lib/supabase.ts` (van fijas ahí porque en Vercel quedó una variable vieja que pisaba a `.env.local`).

## Reglas del servicio
- Comisión: 10% de la mano de obra, sin materiales, solo si el trabajo se hace. Sin cuota mensual.
- Zonas: San Luis capital, La Punta, Juana Koslay y Potrero de los Funes.
- No se publican las redes del profesional. Se publica solo con su autorización.
- La puntuación y el cumplimiento salen de trabajos cerrados; si no hay, figura como "Nuevo".
- No publicar cifras ni testimonios que no sean reales.
- El listado con teléfonos de profesionales no va al repositorio, que es público.

## Tablero: mapa y visitas del blog (13/12/2026)
- `/admin` pide solo la contraseña (el usuario está fijo en el código) y tiene tarjetas, filtros por estado, rubro y zona, mapa (OpenStreetMap, sin costo) y visitas del blog.
- El blog (`blog-reparaciones`, `app/api/visita`) anota nota, país, provincia y ciudad en `rs_visitas` (`sql/visitas.sql`). No guarda IP.
- El historial de Google que muestra el tablero es una foto fija de Search Console en `src/app/admin/Visitas.tsx`.

## Publicidad de la pantalla del auto

- La pantalla vive en el repo `apcm` (`pantalla/`). Se maneja desde la pestaña Publicidad del tablero.
- Tablas `rs_pantalla` (avisos, lectura pública) y `rs_pantalla_estado` (última conexión y vueltas) en el mismo proyecto de Supabase. SQL en `sql/pantalla.sql`.
- La pantalla consulta cada 2 minutos; sin internet usa la última lista guardada.
