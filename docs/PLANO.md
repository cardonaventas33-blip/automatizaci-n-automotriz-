# App o plataforma

> Plano generado con Arquitecto IA · Creadores Digitales IA. Pégalo completo en Claude Code, dentro de una carpeta nueva y vacía.

## 0. Cómo vamos a trabajar (léelo antes de escribir código)

Hola, Claude. Quiero construir el proyecto que se describe abajo y **soy principiante**: ya creé algo con IA, pero no entiendo mucho el código, así que explícame cada paso sin dar nada por sabido. Quiero que seas mi desarrollador senior y mi mentor al mismo tiempo. Estas reglas valen para todo el proyecto:

**Ritmo y comunicación**
1. Trabaja por las fases de la sección 8, una a la vez. No empieces la siguiente hasta que yo te diga "sigue".
2. Antes de cada fase dime en 2 o 3 líneas qué vas a hacer y por qué. Al terminarla dime qué quedó listo, cómo lo pruebo yo (qué abrir, qué tocar y qué debería ver) y qué sigue.
3. Háblame en español sencillo. Si usas una palabra técnica, explícala en una frase la primera vez.
4. Si algo de este plano no está claro o hay una decisión que me toca, pregúntame con opciones concretas y tu recomendación, en vez de adivinar.

**Cuando necesites que yo haga algo**
5. Hay cosas que solo puedo hacer yo: crear cuentas, iniciar sesión, pagar, verificar mi correo o copiar claves. Cuando llegue ese momento, detente y dame instrucciones numeradas: el enlace exacto, qué botón tocar, qué opción elegir y qué debo ver en pantalla al terminar. Espera mi confirmación antes de seguir.
6. Nunca me pidas que pegue contraseñas, claves o tokens en este chat. Dime el nombre exacto de la variable y que la pegue yo en el archivo `.env.local`. Tú solo verificas que exista, sin mostrar su valor.
7. Si hace falta instalar algo en mi computadora (Node.js, Git u otra herramienta), primero revisa si ya lo tengo y, si falta, dame el enlace oficial y los pasos para mi sistema operativo.

**Calidad y seguridad**
8. Usa primero opciones gratuitas (los planes gratis de Vercel, Supabase y similares). Si algo va a costar dinero, avísame antes, con el precio y una alternativa.
9. Seguridad desde el principio: las claves solo en variables de entorno (con `.env.local` en `.gitignore`) y nunca en el código que corre en el navegador; valida en el servidor todo lo que envíe un usuario; si hay cuentas, cada persona solo puede ver y cambiar lo suyo (por ejemplo, con RLS en Supabase); las contraseñas y los pagos siempre con un servicio especializado, nunca hechos a mano.
10. Prueba cada parte antes de decir que funciona: corre el proyecto, revisa que no haya errores en la terminal ni en la consola del navegador y que se vea bien en el celular.
11. Si aparece un error, explícame en una frase qué pasó y arréglalo tú. No me pidas editar código a mano salvo que no haya otra forma.
12. Guarda el avance con Git: un commit con un mensaje claro al cerrar cada fase.

**Memoria del proyecto**
13. Crea `PROGRESS.md` en la raíz con la fase actual, lo hecho, lo que falta, las decisiones tomadas y lo que está pendiente de mi parte. Actualízalo al cerrar cada fase. Si en otra sesión te escribo "continúa", lee primero `PROGRESS.md` y `docs/PLANO.md` y sigue desde ahí.
14. Guarda este plano completo en `docs/PLANO.md` al empezar, para no perderlo.

## 1. Visión del proyecto
Plataforma web responsiva para asesores y vendedores automotrices que registra clientes y vehículos, permite diagnósticos visuales en planta y envía actualizaciones en tiempo real al cliente con vista gráfica del automóvil. Resuelve la falta de transparencia y comunicación entre taller/concesionario y cliente, reduciendo llamadas y mejorando la conversión. Éxito V1: registro/recepción rápido, flujo de diagnóstico con fotos/marcados, visor de seguimiento público por link/WhatsApp y panel básico para asesores que muestra vehículos en planta y estado.

## 2. Para quién es
- Visitante público (cliente final): recibe link de seguimiento (no requiere cuenta), ve estado del vehículo, fotos y progresos. Puede enviar mensajes básicos (formulario de contacto).
- Asesor / Vendedor (usuario autenticado): crea la recepción, toma fotos, marca diagnóstico en vista del auto, actualiza estado y envía notificaciones por WhatsApp o link. Gestión diaria desde tablet/phone.
- Administrador (usuario autenticado, rol superior): administra usuarios asesores, visualiza historial completo de clientes y exporta listas. Control de permisos y configuración de plantillas de mensajes.

## 3. Funciones
**Versión 1 (imprescindible)**:
- Recepción rápida: formulario para cliente y vehículo (placa obligatoria).
- Detección de placa duplicada con opción de elegir vehículo existente o crear nueva entrada.
- Captura de fotos del vehículo (móvil/tablet) y anotaciones visuales básicas (puntos marcados sobre imagen: pin + texto).
- Panel táctil para asesores con lista de vehículos en planta, búsqueda por placa/cliente y filtros por estado.
- Generación de enlace público de seguimiento por vehículo y envío manual por WhatsApp (link) desde la interfaz.
- Página pública de seguimiento (sin cuenta) que muestra estado, fotos y notas cronológicas.
- Autenticación simple para asesores/administrador (email + contraseña) y RLS en la base de datos.
- Validación en servidor de todos los inputs y variables sensibles en .env.local.
- Registro de actividad (audit trail) mínimo: quién creó/actualizó vehículo y cuando.

**Para después**:
- Chat en tiempo real dentro del seguimiento (websocket & mensajes persistentes).
- Pagos integrados para servicios (cobro desde la plataforma).
- Integración automática con WhatsApp Cloud API (envío masivo/automatizado).
- Reconocimiento automático de matrícula por foto (OCR).
- Plantillas y flujos avanzados para ventas y recordatorios programados.

## 4. Pantallas y recorrido
Pantallas/rutas:
- /login: login para asesores/administrador (email, password).
- /dashboard (escritorio): lista de vehículos en planta, filtros (placa, estado, asesor), resumen KPI simple (cantidad en planta, nuevos hoy).
- /vehicle/new (tablet/phone) — "Recepción rápida": formulario cliente/vehículo con botón "Escanear placa" (opcional) y "Guardar y abrir diagnóstico".
- /vehicle/:id (tablet) — "Ficha del vehículo (Asesor)": fotos, botones grandes: "Agregar foto", "Marcar", "Enviar link", "Cambiar estado". Cronología de notas.
- /vehicle/:id/edit (tablet) — "Anotar sobre imagen": vista de la foto con posibilidad de añadir pins (x,y) y texto; cada pin guarda autor y timestamp.
- /public/:publicId — "Seguimiento público (Cliente)": vista read-only con placa, estado actual, galería de fotos con pins visibles y línea de tiempo de actualizaciones. Botón "Contactar" que abre formulario o enlace a WhatsApp.
- /admin/users — "Gestión de usuarios" (solo admin): lista de asesores, crear/desactivar.
- /activity — "Registro de actividad" (admin): lista de eventos básicos.

Recorrido principal (asesor en tablet):
1. Login en /login.
2. Abrir /vehicle/new, completar cliente y placa; si la placa existe, elegir registro o crear nuevo.
3. Guardar y abrir /vehicle/:id.
4. Tomar fotos con "Agregar foto", seleccionar una y "Marcar" para colocar pins con texto.
5. Actualizar estado a "En diagnóstico", luego a "Listo para aprobación" según avance.
6. Pulsar "Enviar link" y copiar/enviar el link público por WhatsApp al cliente.
7. Cliente abre /public/:publicId en su móvil y recibe actualizaciones sin cuenta.

## 5. Datos que guarda
Colecciones/tablas (Supabase recommended si hay cuentas y datos):
- users (admin/asesor)
  - id (uuid), email (texto), name (texto), role (texto: "asesor"|"admin"), created_at (timestamp)
  - Visible/edita: admin administra; asesores solo ver su propio perfil.
- customers
  - id (uuid), name (texto), whatsapp (texto), email (texto opcional), created_at
  - Ver/editar: asesores y admin pueden ver/crear; clientes no.
- vehicles
  - id (uuid), placa (texto, único), brand (texto), model (texto), year (int), mileage (int), body_type (texto), customer_id (uuid), status (texto), public_id (uuid o slug), created_by (user id), created_at
  - Ver/editar: asesores/administrador; público solo por public_id read-only.
- photos
  - id, vehicle_id, storage_path (texto), taken_by (user id), created_at
  - Visible: asesores/admin; público ve fotos a través de endpoint público.
- annotations (pins)
  - id, photo_id, x_pct (float), y_pct (float), text (texto), author_id, created_at
  - Visible: asesores/admin; público ve texto y posición.
- activity_logs
  - id, actor_id, action (texto), target_type, target_id, timestamp
  - Solo admins/asesores para auditoría.
Si no guarda datos: no aplica (se guardan clientes/vehículos/fotos).

Seguridad: RLS en Supabase para que un asesor solo pueda editar vehículos que creó o los que pertenezcan a su planta (si aplica). Validación y autorización en el servidor.

## 6. Tecnología
- Next.js (App Router) con TypeScript: framework simple, SSR/SSG y rutas claras.
- Tailwind CSS: rápido para estilos responsivos y diseño móvil-first.
- Vercel: despliegue gratuito y fácil para Next.js.
- Supabase (Postgres + Auth + Storage): todo en uno para cuentas, base de datos y almacenamiento; permite RLS.
- Resend para correos (notificaciones por email) — opción simple para plantillas transaccionales.
- WhatsApp Cloud API de Meta para mensajes desde la plataforma (el envío manual requiere configurar token en .env).
- Almacenamiento de fotos en Supabase Storage (URL privadas/públicas controladas).
- IA (opcional futuro): proveedor externo con clave en .env si se agrega OCR o generación de texto automático. Aviso: costo por uso.
Razonamiento: todas las piezas son gratuitas o con tier gratuito, integran bien con Next.js y simplifican RLS/autenticación.

## 7. Diseño
Dirección visual: elegante y premium, foco en legibilidad y fotografías de vehículos.
- Paleta: #0F172A (azul oscuro), #111827 (gris oscuro), #F8FAFC (fondo claro), #F59E0B (acento cálido), #10B981 (estado OK).
- Tipografías: Inter (Google Fonts) para interfaz, Poppins para títulos si se busca un toque premium.
- Sensación: limpio, mucho espacio blanco, tarjetas con sombra ligera, botones grandes para tablet/móvil.
- Componentes clave: header con búsqueda por placa, tarjeta de vehículo (foto mini, placa, estado), galería de fotos con modal, controlador táctil grande para "Agregar foto" y "Marcar", timeline de actualizaciones.
- Accesibilidad: contraste mínimo AA, tamaños de toque ≥44px, etiquetas visibles, roles ARIA en botones y modals. Animaciones sutiles: microtransiciones al abrir modal y al añadir pin.

## 8. Plan de construcción por fases
### Fase 0: Preparación
Objetivo: configurar entorno y primer despliegue con plantilla.
Tareas:
- Crear repositorio y proyecto Next.js (App Router + TS).
- Configurar Tailwind y primera página.
- Crear cuenta en Vercel y desplegar demo inicial.
Lo que necesito de ti: cuenta Vercel (gratis) y autorización para conectar repo; variables iniciales vacías en .env.local.
Listo cuando: app inicial desplegada en Vercel y accesible públicamente (/).

### Fase 1: Autenticación y modelos básicos
Objetivo: usuarios, clientes y vehículos persistentes.
Tareas:
- Crear proyecto Supabase (Auth, DB, Storage).
- Tablas users, customers, vehicles con RLS básico.
- Login /login y dashboard con lista de vehículos (mock).
- Primer deploy con conexión a Supabase.
Lo que necesito de ti: cuenta Supabase (gratis), pegar SUPABASE_URL y SUPABASE_ANON_KEY en .env.local.
Listo cuando: puedes crear usuario, iniciar sesión y ver lista de vehículos en /dashboard.

### Fase 2: Recepción rápida y duplicado de placa
Objetivo: formulario de recepción que detecta placas duplicadas.
Tareas:
- Implementar /vehicle/new con búsqueda por placa y UI de elección entre existente o nuevo.
- Crear relaciones con customers.
- Validación server-side y mensajes de error.
Lo que necesito de ti: textos para placeholders y mensajes (o usar [por definir]).
Listo cuando: al ingresar placa conocida aparece opción para usar registro existente y al guardar se crea vehículo y redirige a su ficha.

### Fase 3: Fotos y anotaciones básicas (tablet)
Objetivo: capturar fotos y añadir pins sobre imágenes.
Tareas:
- Integrar Supabase Storage para subir fotos desde móvil/tablet.
- Implementar /vehicle/:id con galería y modal de anotación (guardar x_pct,y_pct,text).
- Mostrar anotaciones en la vista pública.
Lo que necesito de ti: nada adicional (uso de Supabase Storage ya configurado).
Listo cuando: puedes tomar/subir foto, añadir pin con texto y verlo en la ficha.

### Fase 4: Envío de link público y página de seguimiento
Objetivo: generar y compartir link público que el cliente puede abrir sin cuenta.
Tareas:
- Generar public_id y ruta /public/:publicId con vista read-only.
- Botón "Enviar link" que copia link; integración manual con WhatsApp (abrir wa.me/?text=...).
- Permisos: fotos y anotaciones visibles solo vía public_id.
Lo que necesito de ti: plantilla del texto de mensaje para WhatsApp/email (o usar [por definir]).
Listo cuando: el cliente abre /public/:id y ve fotos, pins y timeline.

### Fase 5: Roles, actividad y despliegue final
Objetivo: pulir roles, registrar actividad y checklist final.
Tareas:
- Implementar RLS completo, página /admin/users, tabla activity_logs.
- Pruebas end-to-end y ajustes de diseño móvil.
- Despliegue final en Vercel con variables en producción.
Lo que necesito de ti: cuentas finales y claves en .env.production (SUPABASE_SERVICE_ROLE no compartir aquí), acceso a Resend si usas email.
Listo cuando: admin puede crear/desactivar asesores, logs muestran acciones y la app está desplegada con HTTPS.

### Fase 6: Publicación y pruebas finales
Objetivo: preparar para uso real y entrega.
Tareas:
- Test con 2-3 usuarios reales, corregir bugs, optimizar rendimiento de imágenes.
- Crear guía corta de uso para asesores.
Lo que necesito de ti: 2 usuarios asesores para pruebas y fotos de ejemplo (opcional).
Listo cuando: pruebas realizadas y feedback crítico corregido.

## 9. Lo que vas a necesitar de mí
- Cuenta Vercel (Fase 0) — gratis; para despliegue.
- Cuenta Supabase (Fase 1) — gratis; pegar SUPABASE_URL, SUPABASE_ANON_KEY y luego SUPABASE_SERVICE_ROLE en entorno de servidor.
- Cuenta Resend (Fase 5, si envíos por email) — gratis/plan pago según uso; API key en .env.
- WhatsApp Cloud API (Fase 4/5 si se automatiza): registro en Meta Developers y token; proporciona App ID y access token (gratis hasta límites, puede requerir verificación).
- Textos y microcopy (Fase 2/4): mensajes para WhatsApp/email, nombres de estados, placeholders (puede ser [por definir]).
- Fotos de ejemplo o branding (Fase 3/6): logo y 3-5 fotos de alta calidad para mockups (opcional, gratis si las provees).
- Decisión sobre países para cobros (si luego se añade pagos) — indicar en qué país cobrarás (Fase futura).
- Usuarios de prueba (Fase 6): emails para crear 2-3 asesores y 1 admin.
- Nota de seguridad: nunca compartas claves en chats; pega las variables en .env.local cuando el instructivo lo requiera.

---

## Para empezar

Guarda este plano en `docs/PLANO.md` y crea `PROGRESS.md`. Luego revisa qué tengo instalado en mi computadora, explícame en pocas líneas cómo vamos a construir el proyecto y arranca con la **Fase 0**. Una fase a la vez: al terminar cada una, esperas mi "sigue".
