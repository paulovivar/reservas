# Research: Reserva de Canchas de Fútbol

**Fecha**: 2026-12-01 | **Plan**: [plan.md](./plan.md)

El stack (TypeScript, React, Tailwind CSS, NestJS, PostgreSQL, TypeORM, Docker) lo fija la
constitución y no se reevalúa. Aquí se resuelve cómo usarlo. Las versiones se consultaron en el
registro de npm el 2026-12-01; su compatibilidad conjunta se confirma al instalar (primera tarea).

## R1. Versiones y herramientas

- **Decision**: Node.js 26 (instalado: 26.13), TypeScript 6.0.x, NestJS 12, TypeORM 1.1,
  PostgreSQL 17 en Docker, React 19, Vite 8, Tailwind CSS 4, React Router 8, Vitest 5.
- **Rationale**: `@nestjs/cli` 12 depende de TypeScript `~6.0.2`; usar 7.0 daría dos compiladores.
  Vitest sirve para backend y frontend; en backend usa `unplugin-swc`, porque NestJS y TypeORM
  necesitan los metadatos de decoradores.
- **Alternatives considered**: TypeScript 7.0 (fuera del rango de Nest CLI); Jest + ts-jest
  (`ts-jest` exige TypeScript <7 y sería un segundo framework de pruebas).

- **Comprobado al implementar (2026-12-01)**: las versiones instalan, compilan y prueban juntas. El
  contenedor publica PostgreSQL en 127.0.0.1:5433, porque 5432 puede estar ocupado por otra
  instalación local.

## R11. Una reserva por cancha (FR-014, FR-021; clarificación 2026-12-02)

- **Decision**: Dentro de la transacción de creación, antes de las consultas previas, se bloquea
  la fila del usuario con `SELECT ... FROM app_user WHERE id = $1 FOR UPDATE`. Así las reservas de
  un mismo usuario se crean en serie y la consulta "¿tiene una reserva activa y no terminada en esta
  cancha?" es fiable. Los índices de R2 se mantienen. Sin migración.
- **Orden de comprobación** (spec, casos límite): cancha del usuario → `USER_COURT_TAKEN`, horario
  del usuario → `USER_SLOT_TAKEN`, cancha ocupada → `COURT_TAKEN`. La reclasificación tras un
  `23505` usa el mismo orden.
- **"No terminada"**: `(date, start_hour) >= ahora` con el reloj del club (R3). La reserva en curso
  cuenta; la del historial no.
- **Rationale**: La regla depende de la hora actual, así que ningún índice la expresa: un
  `UNIQUE (user_id, court_id) WHERE status = 'active'` impediría para siempre volver a reservar una
  cancha ya jugada, porque las reservas pasadas siguen `active`. El bloqueo afecta solo a peticiones
  simultáneas del mismo usuario y no puede causar interbloqueos: cada transacción bloquea una sola
  fila de usuario, siempre la suya y siempre primero.
- **Límite aceptado**: esta regla la garantiza la aplicación, no la base; un `INSERT` directo en SQL
  podría saltársela. La garantía de la constitución (Principio II) es sobre colisiones de cancha y
  sigue en la base con `ux_reservation_court_slot`.
- **Alternatives considered**: índice parcial por `(user_id, court_id)` (incorrecto, ver arriba);
  trigger en PostgreSQL con `now()` (usaría el reloj de la base y no el puerto `Clock` que usan las
  pruebas); estado `finished` actualizado por una tarea programada (proceso extra y una ventana en
  que el estado no coincide con la hora); `SERIALIZABLE` (obliga a reintentos).

## R13. Confirmación tras reservar (FR-010, FR-021; clarificación 2026-12-03)

- **Decision**: La página de cancha guarda en su estado la reserva recién creada, que ya devuelve
  el `201` de `POST /reservations` (cancha, fecha, inicio–fin). Mientras exista, muestra en verde
  "Reserva confirmada: …" en lugar del aviso informativo de FR-021. Se borra al cambiar de fecha o al
  salir de la página; al volver, `myReservation` produce el aviso. La grilla se recarga igual que
  antes y queda bloqueada por `myReservation`.
- **Rationale**: Usar la respuesta del `POST` evita pedir otra vez la reserva y muestra exactamente
  lo que se guardó. Es estado de una sola pantalla: no requiere contexto global ni cambios en la API.
  Confirmación y aviso usan estilos distintos (verde frente a ámbar) porque el problema reportado fue
  que el aviso se leía como un error justo después de reservar.
- **Alternatives considered**: conservar la confirmación en la URL o en `sessionStorage` (la spec
  pide mostrarla solo hasta cambiar de fecha o salir); redirigir a "Mis Reservas" (descartado en la
  clarificación); un campo nuevo en la respuesta de disponibilidad (el servidor no sabe qué se acaba
  de reservar en esa pantalla).

## R12. Horario de reservas 07:00–24:00 (FR-008, FR-022; constitución 2.0.0)

- **Decision**: El horario vive en una sola constante del dominio (apertura 7, cierre 24). La
  grilla y la validación derivan de ella: 17 bloques, de 07:00–08:00 a 23:00–24:00. Una reserva que
  empieza antes de las 07:00 se rechaza con el código nuevo `OUTSIDE_BOOKING_HOURS` (400, "Solo se
  puede reservar de 07:00 a 24:00"), comprobado antes que `PAST_BLOCK`. En la base, una migración
  reemplaza `reservation_start_hour_check` (0–23) por `ck_reservation_start_hour` (7–23) con
  `NOT VALID`.
- **Rationale**: Con una sola constante, un cambio futuro de horario toca un archivo. El código
  propio da el mensaje exacto de la spec; reutilizar `VALIDATION_ERROR` daría "Revisa los datos
  ingresados". Va antes de `PAST_BLOCK` porque un intento a las 05:00 de hoy, por la tarde, debe
  explicar el horario (spec, caso límite "Madrugada"). La restricción en la base mantiene la regla
  aunque se escriba por otra vía, y `NOT VALID` la aplica solo a filas nuevas: el 2026-12-03 no hay
  reservas antes de las 07:00, pero una base con datos anteriores migraría sin fallar.
- **Reservas anteriores fuera de horario**: si existieran, siguen en "Mis Reservas" y cuentan para
  los límites; la grilla no las muestra porque no tiene esos bloques.
- **Alternatives considered**: horario configurable por variable de entorno (la spec fija un solo
  horario; sería código sin uso, Principio V); mostrar la madrugada como "Cerrado" (descartado en la
  clarificación); validar solo en la aplicación (la base aceptaría horas fuera de rango); cambiar el
  patrón de `startTime` a 07–23 en el DTO (daría `VALIDATION_ERROR`, no el mensaje de la spec).

## R2. Prevención de colisiones

- **Decision**: Transacción `READ COMMITTED` con dos consultas previas (¿el usuario ya reservó ese
  horario?, ¿la cancha está ocupada?) y el `INSERT`, respaldada por dos índices únicos parciales
  `WHERE status = 'active'`: `(court_id, date, start_hour)` y `(user_id, date, start_hour)`.
  Una violación `23505` hace rollback y se traduce a 409.
- **Rationale**: Cumple el Principio II. Como los bloques son fijos, dos reservas chocan solo si
  coinciden exactamente, y basta un índice único. Los parciales permiten re-reservar lo cancelado.
- **Mensaje determinista**: si se violan varias reglas, se informa una sola, en el orden de R11
  (cancha del usuario → horario del usuario → cancha ocupada). PostgreSQL informa una sola
  restricción, así que tras el rollback se consulta de nuevo en ese orden. Si ninguna aparece (se
  canceló entretanto), se usa el nombre de la restricción violada.
- **Alternatives considered**: `EXCLUDE USING gist` (innecesaria con bloques fijos);
  `SERIALIZABLE` (obliga a reintentos); bloqueo pesimista (no hay fila que bloquear si está libre).

## R3. Fecha, hora y zona horaria

- **Decision**: Zona `America/Guayaquil`, definida como constante del dominio. Cada reserva guarda
  `date` y `start_hour` (0–23) en hora local del club. Un puerto `Clock` entrega `{ date, hour }`
  local. Un bloque **inició** si `(date, hour) <= ahora` y **terminó** si `(date, hour) < ahora`.
- **Rationale**: Las cinco canchas llevan nombres de ciudades de Ecuador continental, sin horario
  de verano. El usuario confirmó la zona el 2026-12-01 y consta en la spec. El servidor decide "hoy"; no se confía en el reloj del navegador.
- **Alternatives considered**: `timestamptz` (más conversiones sin beneficio con una sola zona);
  reloj del cliente (manipulable).

## R4. Sesiones

- **Decision**: Sesión en servidor con `express-session` + `connect-pg-simple` (tabla
  `user_session`), cookie `httpOnly`, `sameSite=lax`, `secure` en producción, `maxAge` de 24 h,
  `rolling: true`, `resave: false`, `saveUninitialized: false`. El identificador se regenera al
  iniciar sesión y registrarse; cerrar sesión la destruye.
- **Rationale**: FR-003 exige expiración por **inactividad** y cierre efectivo inmediato. `rolling`
  renueva el plazo en cada petición. La cookie no es legible por JavaScript.
- **Alternatives considered**: JWT (no se revoca sin una lista en servidor y la expiración
  deslizante exige reemitir tokens); tabla y guard propios (más código que mantener).

## R5. Contraseñas

- **Decision**: `scrypt` de `node:crypto` (N=2^16, r=8, p=2, sal aleatoria de 16 bytes) y
  comparación con `timingSafeEqual`. Si el correo no existe, se verifica contra un hash ficticio.
- **Rationale**: Sin dependencias nativas que compilar en Windows. El hash ficticio iguala los
  tiempos, en línea con "sin revelar cuál de los dos falló".
- **Alternatives considered**: `argon2` y `bcrypt` (dependencia adicional).

## R6. Bloqueo por intentos fallidos (FR-020)

- **Decision**: Tabla `login_attempt` por correo normalizado. El intento se cuenta **antes** de
  verificar la contraseña con un único `INSERT ... ON CONFLICT DO UPDATE ... WHERE` no bloqueado
  `RETURNING`. Si no devuelve fila, está bloqueado (429). El quinto intento contado fija
  `locked_until = ahora + 15 min`; un acierto borra la fila; con el bloqueo vencido, el conteo
  vuelve a 1.
- **Rationale**: Leer, verificar y luego contar dejaría pasar peticiones simultáneas con el
  contador en 0. La sentencia única es atómica y no retiene una conexión durante el hash.
- **Alternatives considered**: `SELECT ... FOR UPDATE` durante la verificación (permite agotar el
  pool); `@nestjs/throttler` (limita por IP y no por correo); memoria (se pierde al reiniciar).

## R7. Códigos HTTP y formato de error

- **Decision**: Cuerpo `{ code, message }`, con `message` en español. Además de 400, 401, 409 y
  5xx se usan **404** (reserva inexistente, ajena o ya cancelada) y **429** (bloqueo de acceso).
  Una cancha fuera del catálogo responde 400 (Principio I).
- **Rationale**: 404 no revela si la reserva ajena existe; 429 es el código semántico del bloqueo.
  El Principio IV exige códigos semánticos y enumera cuatro; ambos se justifican en *Complexity
  Tracking* del plan. El usuario los confirmó el 2026-12-01.
- **Alternatives considered**: 403 para reservas ajenas (revela que existen); 401 para el bloqueo
  (se confunde con credenciales incorrectas); 400 para ambos (no semántico).

## R8. Base de datos en `/db`

- **Decision**: `/db` es un paquete npm con Docker Compose, migraciones TypeORM y semilla. Se
  ejecuta con Node directamente (`node migrate.ts`), usando solo sintaxis borrable. El backend
  define entidades con `synchronize: false` y sin relaciones; las claves foráneas viven en las
  migraciones.
- **Rationale**: La constitución pide la semilla en `/db` y TypeScript en los scripts. Evita un paso
  de compilación y dependencias circulares entre entidades en ESM.
- **Alternatives considered**: Migraciones en `/backend` (la semilla quedaría separada);
  `synchronize: true` (no crea con seguridad los índices parciales y puede perder datos).

## R9. Frontend

- **Decision**: Componentes funcionales y Hooks, `fetch` con un envoltorio propio y `useState`/
  `useEffect`. Calendario con `<input type="date" min max>`, usando los límites que envía el
  servidor. Proxy de Vite de `/api` al backend, para trabajar en un mismo origen.
- **Rationale**: Cuatro vistas no justifican una librería de estado ni de calendario. El mismo
  origen evita CORS y hace funcionar la cookie `sameSite=lax`.
- **Alternatives considered**: TanStack Query, Redux, `react-day-picker` (dependencias sin valor
  inmediato, Principio V).

## R10. Pruebas

- **Decision**: Unitarias para las funciones puras del dominio; integración HTTP (Vitest +
  Supertest) contra PostgreSQL real (`reservas_test`) con `Clock` sustituido; componentes con React
  Testing Library. La prueba de SC-003 lanza 50 peticiones simultáneas de 50 usuarios.
- **Rationale**: Los índices y la concurrencia solo se demuestran con PostgreSQL real.
- **Alternatives considered**: SQLite o repositorios simulados (no prueban la restricción).
