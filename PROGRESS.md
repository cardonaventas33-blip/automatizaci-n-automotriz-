# PROGRESS — Seguimiento Taller

> Si en otra sesión escribes "continúa", Claude lee este archivo y `docs/PLANO.md` y sigue desde aquí.

## Fase actual
**Fase 3: Fotos y marcas sobre fotos** — construida y probada (seguridad en la base + vista previa) el 2026-12-09.
Falta: publicarla y que la pruebes con fotos reales desde el celular o la tablet.
**Siguiente: Fase 4 (link público de seguimiento para el cliente)** — espera tu "sigue".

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

### Fase 3
- Almacén privado `vehicle-photos` en Supabase (solo JPG/PNG/WebP, máx. 5 MB) y tablas `photos` y
  `annotations` con RLS (`supabase/migrations/0004_fotos.sql`). Probado: el personal sube y marca;
  extraños y gente sin sesión ven 0 fotos y no pueden subir; no se puede poner un pin a nombre de otro.
- Ficha del carro: sección "Fotos del vehículo" con botón grande "Agregar foto" (cámara o galería, varias a la vez).
  La foto se achica en el celular (máx. 1600 px) antes de subirla; el servidor revisa que sea una imagen real.
- `/vehicle/[id]/foto/[photoId]`: botón "Marcar" → tocar el punto → escribir qué se encontró → "Guardar marca".
  Pines numerados, lista con autor y hora, quitar marca (autor o admin), borrar foto, pasar a la foto anterior/siguiente.
- Las fotos se ven con enlaces temporales de 1 hora (nunca públicos).

## Falta
- Fase 4 en adelante (ver `docs/PLANO.md`, sección 8). Los pines se mostrarán al cliente en la página pública (Fase 4).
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
- Confirmar que apagaste "Allow new users to sign up" en Supabase.
