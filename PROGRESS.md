# PROGRESS — Seguimiento de Taller

> Si en otra sesión escribes "continúa", Claude lee este archivo y `docs/PLANO.md` y sigue desde aquí.

## Fase actual
**Fase 1: Autenticación y modelos básicos** — terminada el 2026-12-09 (falta tu prueba de login real en el celular).
**Siguiente: Fase 2 (Recepción rápida y placa duplicada)** — espera tu "sigue".

Página publicada: https://automatizaci-n-automotriz.vercel.app

## Hecho
### Fase 0
- Plano en `docs/PLANO.md`. Next.js 16 (App Router + TypeScript) + Tailwind 4 en
  `C:\Users\cardo\OneDrive\Documentos\Proyectos\seguimiento-taller`.
- Colores y letras del plano (azul oscuro, ámbar, verde OK; Inter + Poppins). Página de inicio en español.
- Código en GitHub (privado): `cardonaventas33-blip/automatizaci-n-automotriz-`, rama `main`.
- Vercel (equipo "tres leones") publica solo con cada push a `main`.

### Fase 1
- Proyecto Supabase `seguimiento-taller` (ref `aytxvuosrbfopjjcdhwj`, us-east-1, plan gratis).
- Tablas `profiles`, `customers`, `vehicles` con RLS (`supabase/migrations/0001_base.sql`):
  - Solo cuentas **activas** ven datos; un usuario nuevo queda inactivo hasta que un admin lo active.
  - Asesor edita solo los vehículos que creó; admin edita todo; borrar solo admin.
  - Sin sesión no se ve nada (probado).
- `/login` (validación en servidor con zod, mensaje genérico de error) y `/dashboard` protegido
  con KPIs (en planta, nuevos hoy), búsqueda por placa y filtro por estado.
- `src/proxy.ts` renueva la sesión y manda a `/login` a quien no la tenga.
- Usuario administrador creado y activado. 3 carros de prueba: PRB001, PRB002, PRB003 ("Cliente de prueba").
- Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

## Falta
- Fase 2 en adelante (ver `docs/PLANO.md`, sección 8).
- Borrar los carros de prueba cuando haya datos reales.

## Decisiones tomadas
- Nombre de trabajo: "Seguimiento de Taller" (cambiable cuando haya marca).
- Proyecto de Supabase propio, separado del CRM de ventas. Se pausó el proyecto viejo
  "panel de control threelions" (no se borró) para liberar el cupo gratis.
- Las cuentas se crean desde Supabase (registro público desactivado); en la Fase 5 el admin las creará desde la app.
- Estados del vehículo: recibido, en diagnóstico, listo para aprobación, en reparación, listo para entrega, entregado.
- Placa: solo letras y números en mayúscula (4 a 8), única.
- En pruebas locales corre en el puerto 3001 (el 3000 es del CRM).

## Pendiente de tu parte
- Probar el login con tu usuario en el celular.
- Fase 2: textos de ayuda y mensajes (o usamos los que yo proponga).
