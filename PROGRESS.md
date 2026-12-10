# PROGRESS — Seguimiento Taller

> Si en otra sesión escribes "continúa", Claude lee este archivo y `docs/PLANO.md` y sigue desde aquí.

## Fase actual
**Fase 2: Recepción rápida + diseño del video + diagnóstico 3D** — construida y probada en la base el 2026-12-09.
Falta: publicarla y que pruebes con tu usuario (login → nueva recepción → marcar en el 3D → orden creada).
**Siguiente: Fase 3 (fotos y marcas sobre fotos)** — espera tu "sigue".

Página publicada: https://automatizaci-n-automotriz.vercel.app

## Hecho
### Fase 0
- Plano en `docs/PLANO.md`. Next.js 16 (App Router + TypeScript) + Tailwind 4 en
  `C:\Users\cardo\OneDrive\Documentos\Proyectos\seguimiento-taller`.
- Código en GitHub (privado): `cardonaventas33-blip/automatizaci-n-automotriz-`, rama `main`.
- Vercel (equipo "tres leones") publica solo con cada push a `main`.

### Fase 1
- Proyecto Supabase `seguimiento-taller` (ref `aytxvuosrbfopjjcdhwj`, us-east-1, plan gratis).
- Tablas `profiles`, `customers`, `vehicles` con RLS (`supabase/migrations/0001_base.sql`):
  - Solo cuentas **activas** ven datos; un usuario nuevo queda inactivo hasta que un admin lo active.
  - Asesor edita solo los vehículos que creó; admin edita todo; borrar solo admin.
  - Sin sesión no se ve nada (probado).
- `/login` (validación en servidor con zod) y `/dashboard` protegido. `src/proxy.ts` protege rutas privadas.
- Usuario administrador creado y activado. 3 carros de prueba: PRB001, PRB002, PRB003 ("Cliente de prueba").
- Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### Fase 2
- `/vehicle/new` "Recepción rápida": busca la placa mientras se escribe; si existe, ofrece
  "Usar este vehículo" (si está en planta) o "Recibirlo de nuevo" (si ya se entregó), o "Es otra placa".
- Cliente reconocido por WhatsApp (no se duplica). Celular de 10 dígitos → se guarda con 57.
- Funciones en Supabase: `create_reception` (cliente + vehículo + servicios en un solo paso) y `receive_again`
  (`supabase/migrations/0002_recepcion.sql`, `0003_orden_servicios.sql`). Tabla `service_items` con RLS.
- **Diseño del video del usuario:** toda la app en oscuro con naranja (#f26b1d), barra con logo y menú.
- **Diagnóstico 3D real** (three.js): carro realista (modelo deportivo), se gira con el dedo,
  7 zonas para tocar (llantas, frenos, motor, iluminación, vidrios, carrocería, batería). Cada zona abre su
  tarjeta con servicios y "+ Añadir". Catálogo en `src/lib/services.ts`.
- "Iniciar orden de servicio" → ficha `/vehicle/[id]` con "¡Orden de servicio generada con éxito!",
  lista de servicios, cliente, vehículo y el 3D con las zonas marcadas en naranja.
- Panel con 3 indicadores (en planta, nuevos hoy, en diagnóstico) y conteo de servicios por carro.

## Falta
- Fase 3 en adelante (ver `docs/PLANO.md`, sección 8).
- Borrar los carros de prueba cuando haya datos reales.
- Más adelante: precios y comprobante (como el del video) → con la parte de pagos ("Para después").

## Decisiones tomadas
- Nombre de trabajo: "Seguimiento Taller" (el video decía "Serviteca"; cambiable cuando haya marca).
- Proyecto de Supabase propio, separado del CRM de ventas. Se pausó el proyecto viejo
  "panel de control threelions" (no se borró) para liberar el cupo gratis.
- Las cuentas se crean desde Supabase (registro público desactivado); en la Fase 5 el admin las creará desde la app.
- Estados del vehículo: recibido, en diagnóstico, listo para aprobación, en reparación, listo para entrega, entregado.
- Placa: solo letras y números en mayúscula (4 a 8), única. Un carro que vuelve se "recibe de nuevo".
- Carro 3D realista: modelo "Car Concept" (Khronos, CC BY 4.0) en `public/models/car.glb`, sin logo,
  pintado de azul y comprimido de 11,8 MB a 2,6 MB. El crédito obligatorio se ve en la esquina del 3D
  y está en `public/models/CREDITOS.txt`. Las zonas se resaltan por el nombre de cada pieza del modelo.
- En pruebas locales corre en el puerto 3001 (el 3000 es del CRM).

## Pendiente de tu parte
- Iniciar sesión con tu usuario y probar una recepción completa (la base dice que aún no has entrado).
- Confirmar que apagaste "Allow new users to sign up" en Supabase.
