# PROGRESS — Seguimiento Taller

> Si en otra sesión escribes "continúa", Claude lee este archivo y `docs/PLANO.md` y sigue desde aquí.

## Fase actual
**Fase 4: Link público de seguimiento** — terminada y publicada el 2026-12-10.
Probada por el usuario: cambió PRB001 a "En diagnóstico" con nota (quedó en la base de datos y en su link)
y envió el link por WhatsApp.
**Fase 5 (roles y actividad)**: construida y probada en la base de datos el 2026-12-10; falta que el usuario
la pruebe en línea (crear un asesor de prueba, desactivarlo y ver la actividad).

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

### Ajustes al carro 3D (2026-12-10)
- Sin círculos: se toca directamente la pieza del carro y esa pieza se pinta de naranja.
- Gira solo 360° despacio; se detiene al tocarlo o con un servicio abierto y vuelve a girar a los 5 s
  (no gira si el celular tiene "reducir movimiento").

### Fase 4
- Tabla `vehicle_events` (historial) y función `change_status` con nota (`supabase/migrations/0005_seguimiento_publico.sql`).
  Solo quien recibió el carro o un admin puede cambiar su estado; nadie escribe el historial directo.
- Función pública `get_tracking(public_id)`: devuelve placa, estado, servicios, fotos con marcas e historial.
  **No** devuelve WhatsApp, correo ni datos del asesor. Un link inventado → "página no encontrada" (probado).
- Ficha: "Cambiar estado" (6 botones + nota), "Enviar por WhatsApp" (mensaje listo), "Copiar link",
  "Ver como cliente" y tarjeta "Historial".
- `/public/[publicId]`: saludo con el primer nombre, placa, estado con barra de avance, servicios,
  fotos con marcas numeradas, línea de tiempo. Google no la indexa.
- Las fotos del cliente se firman en el servidor con `SUPABASE_SERVICE_ROLE_KEY` (en `.env.local` y en Vercel).
  Sin esa clave la página sigue funcionando y dice "Foto no disponible por ahora".
- Botón "Escribir al taller por WhatsApp": aparece solo si se pone `TALLER_WHATSAPP` (falta el número).

### Fase 5
- Tabla `activity_logs` que se llena **sola** con disparadores (`supabase/migrations/0006_actividad.sql`):
  vehículo recibido/borrado, cambio de estado, cliente creado, foto subida/borrada, marca puesta/quitada,
  cuenta creada/activada/desactivada, cambio de rol o nombre. Solo el admin la ve; nadie la puede escribir ni borrar.
- Protección: un admin no puede quitarse su propio acceso ni su rol (para no quedarse fuera).
- `/admin/users` (solo admin): lista de cuentas, "Nueva cuenta" (nombre, correo, rol, contraseña temporal),
  cambiar rol, desactivar/activar. Desactivar también bloquea el inicio de sesión en Supabase.
  Las cuentas se crean con `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor; la contraseña la guarda Supabase.
- `/activity` (solo admin): últimos 200 eventos, con filtros (vehículos, fotos, marcas, clientes, cuentas).
- Menú: "Usuarios" y "Actividad" solo para admin; nombres cortos en celular para que todo quepa.
- Probado con SQL: asesor ve 0 eventos y no puede hacerse admin; nadie sin sesión ve nada.

### Modo claro (2026-12-10)
- Botón ☀️/🌙 en la barra, el login, el inicio y la página del cliente. Recuerda la elección en ese dispositivo.
- Los colores son variables en `src/app/globals.css` (`html[data-theme="light"]`); el texto principal usa `text-ink`.
  El fondo del carro 3D también cambia.
- Pantalla de error (`src/app/error.tsx`) que muestra la causa en vez de "This page couldn't load".

## Falta
- (Resuelto) "Usuarios" falló una vez en el iPhone; después de publicar la pantalla de error abrió bien. Si vuelve, la pantalla dirá la causa.
- Que cada asesor pueda cambiar su propia contraseña (hoy recibe una temporal del admin).
- Fase 6 en adelante (ver `docs/PLANO.md`, sección 8).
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
- (Opcional) Número de WhatsApp del taller para el botón "Escribir al taller".

## Mejoras del carro 3D (diciembre 2026)
- Fondo: foto 360° de un taller real ("Autoshop 01", Poly Haven, CC0) en `public/images/taller-360.jpg`.
- Botones sobre el 3D: "Abrir puertas", "Abrir capó", "Abrir atrás" (giran sobre sus bisagras con animación suave).
- Rines: zona nueva en el 3D (tocar el rin) con servicios de reparación, pintura, cambio de rines y válvulas.

## Cierre Fase 5 (10 dic 2026)
- Verificado en la base de datos: el admin desactivó a un asesor desde /admin/users (active=false, acceso bloqueado, evento "usuario_desactivado" en Actividad). Fase 5 completa.
- Siguiente: Fase 6 (pruebas con usuarios reales y guía de uso), cuando el usuario diga "sigue".
- Piso: la foto 360° va en una esfera con la parte de abajo aplanada, así el piso del taller queda a la altura de las llantas (el carro ya no parece flotar).
- Luces: botones Farolas / Stop / Direccionales (fila de abajo del 3D) y tocar un bombillo en el carro lo enciende. Brillo + luz real; las direccionales titilan.
- Farolas: al encenderlas salen dos haces de luz hacia adelante y una mancha iluminada en el piso.
- iPhone: si el 3D no puede abrir (pocas memoria / muchas pestañas), ya no se cae la página: aparece un plan B con botones por zona y "Reintentar 3D". Foto del taller bajada a 2048 px.
- Vista pública en celular: barra de avance sin textos encimados ("Paso X de 6" debajo) y textos largos que ya no se salen.

## Aprobación del cliente (punto 2)
- En su link, el cliente toca ✓ Aprobar o ✗ en cada servicio (o "Aprobar todos"). Solo mientras el carro está en Recibido / En diagnóstico / Listo para aprobación.
- Se guarda con la función segura respond_services (solo cambia servicios de ESE carro). Migración 0007.
- El asesor ve en la ficha: Aprobado / Rechazado / Sin respuesta, y una nota "El cliente respondió..." en el historial y en Actividad.
- Pendiente: precios y total (punto 4), lavado (punto 5, falta lista de combos), WhatsApp automático (punto 3).

## Pestaña Lavado (punto 5)
- /lavado (en el menú junto a Recepción): placa, cliente y WhatsApp opcionales, elegir combo, nota. Lista del día con estados En espera → Lavando → Listo → Entregado, total del día y botón "Avisar por WhatsApp" cuando está listo.
- Combos editables solo por el admin (nombre, qué incluye, precio, ocultar). Iniciales: Lavada sencilla $25.000, Combo 1 $50.000, Combo 2 $70.000 (contenido por definir).
- El precio se toma de la base de datos (no del navegador) y queda copiado en cada lavado. Migración 0008. Actividad registra lavados y cambios de combos.
- Pendiente del usuario: completar qué incluye el Combo 2 y si hay más combos (lo puede hacer él mismo como admin).

## 3D liviano en celular
- En celulares/tablets el 3D va en modo liviano: sin sombras reales, sin luz por bombillo, resolucion normal (dpr 1), reflejos y sombra suave calculados una sola vez.
- Si el celular se queda sin memoria, aparece el plan B con botones y "Detalle:" del motivo (para diagnosticar con una captura). Requiere WebGL 2 (iOS 15+).
- Quitada la revision previa de WebGL: en el iPhone del usuario fallaba aunque el 3D si funciona. Ahora se intenta directo y el plan B solo sale si falla de verdad (con el error real en "Detalle").

## Fecha y hora de recepción (12 dic 2026, rama `feat/fecha-hora-recepcion`)
- Ficha del carro: "🕒 Recibido: 12 dic 2026 · 10:52 a. m." bajo la placa, y en el aviso "¡Orden generada!".
- Panel: cada tarjeta dice "Ingresó: fecha · hora". Link del cliente: "Recibido en el taller: fecha · hora".
- Formato común en `src/lib/dates.ts` (siempre hora de Colombia).
- Columna nueva `vehicles.received_at` = recepción ACTUAL (`created_at` sigue siendo la primera llegada).
  "Recibirlo de nuevo" la pone en la hora actual. Migración 0009 (ya aplicada en Supabase el 12 dic).
  `get_tracking` devuelve `last_received_at`; la línea de tiempo del cliente no cambia.
- El Panel ordena por la recepción actual y "Nuevos hoy" cuenta también los carros recibidos de nuevo hoy.
- Probado en la base de datos (con prueba que se deshace): PRB001 entregado → recibido de nuevo → fecha de hoy.
- Efecto de la migración: la "Última actualización" de los 5 carros quedó en 12 dic 2026, 11:06 a. m.

## Fase 6: preparación para uso real (12 dic 2026, rama `feat/fase-6`, sin publicar)
- Revisión: avisos de seguridad de Supabase son esperados (funciones del link público). Fotos ya optimizadas
  (promedio 277 KB, carga diferida): no se cambió nada ahí.
- `/cuenta` (Mi cuenta): ver nombre/correo/rol y **cambiar la propia contraseña** (pide la actual; mínimo 8).
  Se entra tocando las iniciales arriba a la derecha (ahora también en celular).
- `/guia` (Guía de uso, en el menú): pasos para recibir, fotos y marcas, avisar al cliente, lavado y cuenta.
- Ambas protegidas en `src/proxy.ts`. Compila (`npm run build`). Revisadas con sesión de admin en computador y celular;
  los avisos "contraseñas no iguales" y "contraseña actual no es correcta" funcionan (sin cambiar la real).
- Aviso de modo prueba "Date.now() while prerendering" sale en todas las páginas privadas desde antes (no rompe nada).

### Pruebas que hace el usuario (Fase 6)
1. Crear 2 cuentas de asesor en /admin/users con contraseña temporal.
2. Cada asesor entra desde SU celular, cambia la contraseña en Mi cuenta y lee la Guía.
3. Cada uno recibe un carro de prueba completo: placa → 3D → orden → 3 fotos con marca → enviar link por WhatsApp → cambiar estado.
4. Desde otro celular, abrir el link como cliente y aprobar/rechazar servicios.
5. Registrar un lavado y avisar por WhatsApp.
6. Anotar todo lo que confunda o falle (con captura) y pasárselo a Claude.

## Foto en el Panel de control
- Cada tarjeta del panel muestra la primera foto del carro junto a la placa (enlace privado temporal de 1 hora). Si no tiene foto, sale un dibujo de carro con "Sin foto".

## Firmas, tecnicos y lavadores
- /admin/personal (solo admin): lista de tecnicos y lavadores (solo nombres, sin cuenta). Se pueden desactivar.
- Ficha del carro: cada servicio tiene "Elegir tecnico" y "Marcar hecho" (exige tecnico; guarda fecha). Los rechazados por el cliente no lo muestran.
- Ficha del carro: "Firmas del cliente" al recibir y al entregar, firmando con el dedo. Las firmas no se pueden editar ni borrar; se muestran las de la visita actual (desde received_at).
- Lavado: elegir lavador al registrar o en cada lavado; para "Empezar lavado" se exige lavador si hay lavadores en la lista.
- Migracion 0010. Actividad: personal_creado/editado, firma_recepcion/entrega, servicio_hecho.

## Lector de placa gratis
- Recepcion: boton "Leer placa con foto". Usa Tesseract.js dentro del celular (gratis; la foto no se guarda ni se envia). Descarga el lector una vez (~3 MB) desde un servidor publico.
- Busca sola la placa amarilla; si no, lee toda la foto; si falla, la persona encierra la placa con el dedo. Siempre pide confirmar la placa leida.
- Placas blancas (servicio publico) y de moto se leen peor: confirmar o corregir a mano.

## Firma mejorada y visible para el cliente
- Firma: trazo suave tipo lapicero (curvas + grosor segun velocidad). Arreglado: el recuadro se medía durante la animación de apertura y el trazo salía corrido/cortado.
- Seguimiento publico: seccion "Tus firmas" (al recibir y al entregar, de la visita actual) y aparecen en la linea de tiempo. Migracion 0011 (get_tracking devuelve signatures).
