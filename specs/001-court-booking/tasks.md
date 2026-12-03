---

description: "Lista de tareas para la Reserva de Canchas de Fútbol"
---

# Tasks: Reserva de Canchas de Fútbol

**Input**: Design documents from `/specs/001-court-booking/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Incluidas. El Principio II de la constitución exige pruebas de rechazo de reservas
solapadas y quickstart.md define las pruebas automáticas esperadas. En cada historia se escriben
primero y deben fallar antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin depender de tareas incompletas)
- **[Story]**: Historia a la que pertenece (US1, US2, US3)

## Path Conventions

`backend/src/`, `backend/tests/`, `frontend/src/`, `frontend/tests/` y `db/`, según plan.md.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Crear los tres paquetes npm y confirmar que sus versiones son compatibles

- [X] T001 Crear `.gitignore` en la raíz con `node_modules/`, `dist/`, `coverage/` y `.env`, sin excluir `.env.example`
- [X] T002 [P] Crear el paquete `/db` (`"type": "module"`, TypeScript 6.0.x, `typeorm` 1.1, `pg`, scripts `migrate` y `migrate:test` que ejecutan `node migrate.ts` sin compilar) en `db/package.json`, `db/tsconfig.json` (`erasableSyntaxOnly`) y `db/.env.example` (`DATABASE_URL`, `TEST_DATABASE_URL`)
- [X] T003 [P] Definir el servicio `postgres` (PostgreSQL 17, usuario y base `reservas`, puerto 5433, volumen y healthcheck) en `db/docker-compose.yml`
- [X] T004 [P] Crear el paquete backend NestJS 12 con TypeScript 6.0.x, las dependencias de plan.md y `cookie-signature` para pruebas, script `start:dev` y `experimentalDecorators` + `emitDecoratorMetadata`, en `backend/package.json`, `backend/tsconfig.json`, `backend/nest-cli.json` y `backend/.env.example` (`DATABASE_URL`, `TEST_DATABASE_URL`, `SESSION_SECRET`)
- [X] T005 [P] Crear el paquete frontend React 19 + Vite 8 + Tailwind CSS 4 + React Router 8 + Vitest y React Testing Library (jsdom), con proxy de `/api` a `http://localhost:3000`, en `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html` y `frontend/src/index.css`
- [X] T006 Configurar Vitest con `unplugin-swc` (metadatos de decoradores) y `fileParallelism: false`, porque las pruebas comparten base de datos, en `backend/vitest.config.ts`
- [X] T007 Instalar los tres paquetes y comprobar que compilan juntos; si una versión es incompatible, ajustarla y registrarlo en `specs/001-court-booking/research.md` (R1)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Base de datos, reloj, sesiones y errores que usan todas las historias

**⚠️ CRITICAL**: Ninguna historia empieza antes de terminar esta fase

- [X] T008 Crear la migración inicial en `db/migrations/0001InitUsersAndSessions.ts`: `app_user` (`id` uuid PK `gen_random_uuid()`; `email` `varchar(254)` NOT NULL, UNIQUE; `password_hash` text NOT NULL; `created_at` timestamptz NOT NULL `now()`) y `user_session` (`sid varchar` PK, `sess json` NOT NULL, `expire timestamp(6)` NOT NULL con índice), con su `down`
- [X] T009 Crear el `DataSource` con lista explícita de migraciones y `synchronize: false` en `db/dataSource.ts`, y el ejecutor que carga `.env` con `process.loadEnvFile` y usa `TEST_DATABASE_URL` con el argumento `test`, en `db/migrate.ts`
- [X] T010 [P] Definir `DomainError` y el catálogo único código → HTTP → mensaje con los 13 códigos de `contracts/ui.md` en `backend/src/domain/errors.ts`
- [X] T011 [P] Escribir pruebas unitarias de hora del club (cambio de día en UTC−5, `(date, hour) <= ahora` inició, `(date, hour) < ahora` terminó, hoy + 7 días, cruce de mes y año) en `backend/tests/unit/clubTime.test.ts`
- [X] T012 Implementar las funciones puras `toClubTime`, `hasStarted`, `hasEnded`, `addDays` y la constante `America/Guayaquil` en `backend/src/domain/clubTime.ts`
- [X] T013 [P] Definir el puerto `Clock` (`now(): Date`) en `backend/src/application/ports/clock.ts` y su adaptador en `backend/src/infrastructure/systemClock.ts`
- [X] T014 [P] Configurar TypeORM (`synchronize: false`, `retryAttempts` acotado) desde `DATABASE_URL` en `backend/src/infrastructure/persistence/database.module.ts`
- [X] T015 [P] Configurar `express-session` + `connect-pg-simple` (tabla `user_session`, cookie `reservas.sid`, `httpOnly`, `sameSite=lax`, `secure` en producción, `maxAge` 24 h, `rolling: true`, `resave: false`, `saveUninitialized: false`) en `backend/src/infrastructure/session.ts`
- [X] T016 Crear el guard que responde `UNAUTHENTICATED` sin sesión y el decorador del usuario actual en `backend/src/presentation/auth/session.guard.ts` y `backend/src/presentation/auth/currentUser.decorator.ts`
- [X] T017 Crear el filtro global `{ code, message }` en `backend/src/presentation/errorFilter.ts`: traduce `DomainError`; otros errores HTTP 4xx conservan su estado con `VALIDATION_ERROR`; lo demás es 500 `INTERNAL_ERROR`, con detalle solo en el log del servidor (depende de T010)
- [X] T018 Crear `configureApp` (prefijo `/api`, sesión, filtro y `ValidationPipe` con `whitelist`, `forbidNonWhitelisted` y `transform`) en `backend/src/configureApp.ts`, y ensamblar `backend/src/app.module.ts` y `backend/src/main.ts` (depende de T013–T017)
- [X] T019 Crear utilidades de integración en `backend/tests/integration/support.ts`: app contra `TEST_DATABASE_URL` con `Clock` sustituible, limpieza de tablas entre pruebas (nunca `court`) y creación directa de usuario + sesión firmada, sin usar los endpoints de US1
- [X] T020 Probar el 500 genérico sin traza (SC-006), JSON malformado → 400 y `401` del guard, con un controlador solo de prueba, en `backend/tests/integration/errors.test.ts`
- [X] T021 [P] Crear el envoltorio de `fetch` que lanza `{ code, message }` y usa el mensaje de `INTERNAL_ERROR` ante falta de conexión o respuesta no JSON en `frontend/src/api/client.ts`, con pruebas en `frontend/tests/client.test.ts`
- [X] T022 [P] Crear el componente de mensaje de error en `frontend/src/components/ErrorMessage.tsx` y el arranque con router en `frontend/src/main.tsx` y `frontend/src/App.tsx`

**Checkpoint**: Migraciones aplicadas, backend y frontend inician y las pruebas base pasan

---

## Phase 3: User Story 1 - Registro e inicio de sesión (Priority: P1)

**Goal**: Crear cuenta, iniciar y cerrar sesión, con expiración y bloqueo por intentos

**Independent Test**: Registrar una cuenta, cerrar sesión, ingresar de nuevo y consultar
`/api/auth/me`; sin sesión responde 401 y una ruta protegida lleva a `/ingreso`

### Tests for User Story 1 ⚠️

- [X] T023 [P] [US1] Probar registro (201 con sesión; correo repetido, también con mayúsculas y en simultáneo → 409 `EMAIL_TAKEN`; correo inválido o contraseña de 7 caracteres → 400; el hash nunca se devuelve) en `backend/tests/integration/register.test.ts`
- [X] T024 [P] [US1] Probar ingreso y sesión (200; mismo 401 para correo inexistente y contraseña errónea; identificador regenerado; logout 204 idempotente; sesión vencida → 401; una petición extiende `expire` a 24 h) en `backend/tests/integration/session.test.ts`
- [X] T025 [P] [US1] Probar el bloqueo (20 fallos simultáneos → 5 × 401 y 15 × 429; contraseña correcta bloqueada → 429 y a los 15 min → 200; un acierto reinicia el conteo; correo no registrado igual; sesión activa no se cierra) en `backend/tests/integration/lockout.test.ts`
- [X] T026 [P] [US1] Probar formularios, mensajes de error y redirección de ruta protegida en `frontend/tests/auth.test.tsx`

### Implementation for User Story 1

- [X] T027 [US1] Crear la migración `login_attempt` (`email` `varchar(254)` PK, sin FK; `failed_count` smallint NOT NULL, `CHECK (failed_count BETWEEN 1 AND 5)`; `locked_until` timestamptz, NULL si no hay bloqueo) en `db/migrations/0002LoginAttempts.ts` y registrarla en `db/dataSource.ts`
- [X] T028 [P] [US1] Crear la entidad de `app_user` en `backend/src/infrastructure/persistence/user.entity.ts` y la función pura de normalización de correo (sin espacios extremos, minúsculas) en `backend/src/domain/email.ts`
- [X] T029 [P] [US1] Definir los puertos de usuarios, intentos y hash en `backend/src/application/ports/auth.ts`
- [X] T030 [P] [US1] Implementar hash `scrypt` (N=2^16, r=8, p=2, sal de 16 bytes, `maxmem` suficiente, `timingSafeEqual`) y el hash ficticio en `backend/src/infrastructure/scryptHasher.ts`
- [X] T031 [US1] Implementar el repositorio de usuarios, que traduce `23505` a `EMAIL_TAKEN`, en `backend/src/infrastructure/persistence/user.repository.ts`
- [X] T032 [US1] Implementar el conteo atómico previo con un único `INSERT ... ON CONFLICT DO UPDATE ... WHERE ... RETURNING` y el borrado tras acierto, según research.md R6, en `backend/src/infrastructure/persistence/loginAttempt.repository.ts`
- [X] T033 [US1] Implementar los casos de uso de registro e ingreso (contar, verificar siempre contra un hash real o ficticio, limpiar al acertar) en `backend/src/application/registerUser.ts` y `backend/src/application/logIn.ts`
- [X] T034 [US1] Crear los DTOs de `contracts/openapi.yaml` (correo con formato válido, `maxLength: 254`; contraseña `minLength: 8` al registrar y `minLength: 1` al ingresar) en `backend/src/presentation/auth/auth.dto.ts`
- [X] T035 [US1] Implementar `register`, `login`, `logout` y `me`, regenerando la sesión en registro e ingreso, en `backend/src/presentation/auth/auth.controller.ts` y `backend/src/presentation/auth/auth.module.ts`, e importarlo en `backend/src/app.module.ts`
- [X] T036 [US1] Crear el hook y contexto de sesión (cargar `me`, registrar, ingresar, salir, reaccionar a `UNAUTHENTICATED`) en `frontend/src/hooks/useSession.tsx`
- [X] T037 [US1] Crear las páginas de registro e ingreso en `frontend/src/pages/RegisterPage.tsx` y `frontend/src/pages/LoginPage.tsx`
- [X] T038 [US1] Crear la ruta protegida y la cabecera con "Mis Reservas" y "Cerrar sesión" en `frontend/src/components/ProtectedRoute.tsx` y `frontend/src/components/Header.tsx`, y conectar `/registro` e `/ingreso` en `frontend/src/App.tsx`

**Checkpoint**: La Historia 1 funciona y se prueba sola

---

## Phase 4: User Story 2 - Consultar disponibilidad y reservar un bloque (Priority: P1) 🎯 MVP

**Goal**: Elegir cancha y fecha, ver 24 bloques y reservar sin colisiones (24 bloques: reemplazado por Phase 9)

**Independent Test**: Reservar un bloque futuro y verlo "Reservado" con otro usuario

### Tests for User Story 2 ⚠️

- [X] T039 [P] [US2] Probar las funciones puras de bloques (24 bloques, fin `24:00`, `HH:00`, orden de validaciones temporales) en `backend/tests/unit/slots.test.ts` (24 bloques: reemplazado por Phase 9)
- [X] T040 [P] [US2] Probar canchas y disponibilidad (5 canchas públicas en orden; 401 sin sesión; 24 bloques; estado real con `started`; hoy por defecto; fecha pasada, hoy + 8 y cancha 6 → 400) en `backend/tests/integration/availability.test.ts` (24 bloques: reemplazado por Phase 9)
- [X] T041 [P] [US2] Probar la creación (201; consecutivas; `10:30`, bloque pasado, bloque en curso, hoy + 8, fecha inexistente, campo `endTime` y cancha 6 → 400; 401; hoy + 7 válido; cancelada se puede volver a reservar) en `backend/tests/integration/createReservation.test.ts` (regla de consecutivas y precedencia: reemplazada por T070–T071)
- [X] T042 [P] [US2] Probar las colisiones (50 usuarios simultáneos → 1 × 201, 49 × 409 `COURT_TAKEN` y 1 fila activa; un usuario en dos canchas a la vez → 1 × 201 y 1 × 409 `USER_SLOT_TAKEN`; repetir la propia reserva → `USER_SLOT_TAKEN`; los índices rechazan un `INSERT` directo) en `backend/tests/integration/collisions.test.ts` (regla de consecutivas y precedencia: reemplazada por T070–T071)
- [X] T043 [P] [US2] Probar la grilla (etiquetas, gris no seleccionable, límites del calendario, confirmación, 409 con recarga) en `frontend/tests/court.test.tsx`

### Implementation for User Story 2

- [X] T044 [US2] Crear la migración en `db/migrations/0003CourtsAndReservations.ts` y registrarla en `db/dataSource.ts`: `court` (`id` smallint PK, `CHECK (id BETWEEN 1 AND 5)`; `name` `varchar(50)` NOT NULL, UNIQUE) y `reservation` (`id` uuid PK `gen_random_uuid()`; `user_id` uuid NOT NULL FK; `court_id` smallint NOT NULL FK; `date` date NOT NULL; `start_hour` smallint NOT NULL, `CHECK (start_hour BETWEEN 0 AND 23)`; `status` `varchar(10)` NOT NULL, `'active'` por defecto, `CHECK (status IN ('active','cancelled'))`; `created_at` timestamptz NOT NULL `now()`), con `ux_reservation_court_slot` UNIQUE `(court_id, date, start_hour)` WHERE `status = 'active'` y `ux_reservation_user_slot` UNIQUE `(user_id, date, start_hour)` WHERE `status = 'active'`
- [X] T045 [US2] Crear la semilla idempotente (1 Cancha Azogues, 2 Cancha Cuenca, 3 Cancha Biblian, 4 Cancha Cañar, 5 Cancha Loja) en `db/seeds/courts.ts` y ejecutarla tras migrar en `db/migrate.ts`
- [X] T046 [P] [US2] Implementar las funciones puras de bloques y validación temporal en `backend/src/domain/slots.ts`
- [X] T047 [P] [US2] Crear las entidades sin relaciones en `backend/src/infrastructure/persistence/court.entity.ts` y `backend/src/infrastructure/persistence/reservation.entity.ts`
- [X] T048 [P] [US2] Definir los puertos de canchas y reservas en `backend/src/application/ports/reservations.ts`
- [X] T049 [US2] Implementar el repositorio de canchas en `backend/src/infrastructure/persistence/court.repository.ts`, y el de reservas con consulta de ocupación y creación en transacción `READ COMMITTED` (verificar usuario, verificar cancha, `INSERT`; ante `23505`, rollback y reclasificación según research.md R2) en `backend/src/infrastructure/persistence/reservation.repository.ts`
- [X] T050 [US2] Implementar los casos de uso en `backend/src/application/listCourts.ts`, `backend/src/application/getAvailability.ts` y `backend/src/application/createReservation.ts`, con el orden de validación de data-model.md
- [X] T051 [US2] Crear los DTOs (`startTime` con `^([01][0-9]|2[0-3]):00$`, fecha de calendario válida, sin campos adicionales) en `backend/src/presentation/reservations/reservations.dto.ts`
- [X] T052 [US2] Implementar `GET /courts`, `GET /courts/{courtId}/availability` y `POST /reservations` en `backend/src/presentation/courts/courts.controller.ts`, `backend/src/presentation/reservations/reservations.controller.ts` y `backend/src/presentation/reservations/reservations.module.ts`, e importarlo en `backend/src/app.module.ts`
- [X] T053 [P] [US2] Crear la lista de canchas en `frontend/src/pages/CourtsPage.tsx`
- [X] T054 [P] [US2] Crear la grilla y el diálogo de confirmación en `frontend/src/components/SlotGrid.tsx` y `frontend/src/components/ConfirmDialog.tsx`
- [X] T055 [US2] Crear la página de cancha con calendario (`minDate`/`maxDate`), reserva y recarga, y conectar `/` y `/canchas/:courtId`, en `frontend/src/hooks/useAvailability.ts`, `frontend/src/pages/CourtPage.tsx` y `frontend/src/App.tsx`

**Checkpoint**: Historias 1 y 2 completas: MVP

---

## Phase 5: User Story 3 - Mis Reservas: consultar y cancelar (Priority: P2)

**Goal**: Ver reservas futuras e historial, y cancelar las no iniciadas

**Independent Test**: Con una reserva futura y una pasada, ver ambas listas, cancelar la futura y
comprobar que su bloque vuelve a "Disponible"

### Tests for User Story 3 ⚠️

- [X] T056 [P] [US3] Probar las listas (orden; 14:20 en futuras no cancelable y 15:00 en historial; canceladas y ajenas ausentes; bloque 23:00 con fin `24:00`; 401) en `backend/tests/integration/myReservations.test.ts`
- [X] T057 [P] [US3] Probar la cancelación (204 y bloque libre; iniciada → 409 `RESERVATION_STARTED`; ajena, inexistente y ya cancelada → el mismo 404; id no uuid → 400; dos simultáneas → 1 × 204 y 1 × 404; 401) en `backend/tests/integration/cancelReservation.test.ts`
- [X] T058 [P] [US3] Probar el panel (cancha, fecha y hora; sin botón si no es cancelable; confirmación; lista vacía) en `frontend/tests/myReservations.test.tsx`

### Implementation for User Story 3

- [X] T059 [US3] Agregar la consulta por usuario y el `UPDATE` condicionado a dueño, estado activo y bloque no iniciado, con consulta de causa si no afecta filas, en `backend/src/application/ports/reservations.ts` y `backend/src/infrastructure/persistence/reservation.repository.ts`
- [X] T060 [US3] Implementar los casos de uso en `backend/src/application/listMyReservations.ts` y `backend/src/application/cancelReservation.ts`
- [X] T061 [US3] Agregar `GET /reservations` y `DELETE /reservations/{reservationId}` en `backend/src/presentation/reservations/reservations.controller.ts` y `backend/src/presentation/reservations/reservations.module.ts`
- [X] T062 [US3] Crear el panel reutilizando `ConfirmDialog` y conectar `/mis-reservas` en `frontend/src/hooks/useMyReservations.ts`, `frontend/src/pages/MyReservationsPage.tsx` y `frontend/src/App.tsx`

**Checkpoint**: Las tres historias funcionan

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Comprobar el conjunto

- [X] T063 [P] Revisar que `backend/src/domain/` no importe NestJS ni TypeORM, que las dependencias apunten hacia adentro y que no haya funciones fuera de `specs/001-court-booking/spec.md`
- [X] T064 [P] Contrastar respuestas, códigos y mensajes con `specs/001-court-booking/contracts/openapi.yaml` y `specs/001-court-booking/contracts/ui.md`
- [X] T065 Ejecutar todas las pruebas y las compilaciones de `backend/` y `frontend/`
- [X] T066 Ejecutar la validación manual de `specs/001-court-booking/quickstart.md`, medir SC-001 y SC-002 y dejar SC-007 como pendiente de usuarios de prueba

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup → Foundational → US1 ──→ US2 ──→ US3 → Polish
                        (interfaz) (tabla de reservas)
```

- **Setup**: T007 requiere T002–T006; T006 requiere T004.
- **Foundational**: T009 usa T008; T012 va después de T011; T016 y T017 usan T010; T018 reúne T013–T017; T019 y T020
  requieren T009 y T018.
- **Docker** debe estar en ejecución desde T020.

### User Story Dependencies

- **US1**: solo requiere Foundational.
- **US2**: su backend solo requiere Foundational (las pruebas crean la sesión con T019). Su interfaz
  requiere `useSession` y `ProtectedRoute` de US1 (T036, T038).
- **US3**: requiere la tabla, el repositorio y el controlador de US2, y la interfaz de US1. Sus
  pruebas insertan reservas directamente.
- `db/dataSource.ts`, `backend/src/app.module.ts` y `frontend/src/App.tsx` se editan en varias
  historias: esos cambios van en serie.

### Within Each User Story

Pruebas que fallan → migración → dominio y entidades → repositorios → casos de uso → controladores
→ interfaz.

### Parallel Opportunities

- **Setup**: T002–T005.
- **Foundational**: T010, T011, T013–T015, T021 y T022.
- **US1**: T023–T026; luego T028–T030.
- **US2**: T039–T043; luego T046–T048; T053 y T054.
- **US3**: T056–T058.
- **Polish**: T063 y T064.
- El backend de US1 y el de US2 pueden avanzar a la vez, coordinando los archivos compartidos.

---

## Parallel Example: User Story 1

```bash
Task: "T023 registro en backend/tests/integration/register.test.ts"
Task: "T024 sesión en backend/tests/integration/session.test.ts"
Task: "T025 bloqueo en backend/tests/integration/lockout.test.ts"
Task: "T026 formularios en frontend/tests/auth.test.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T046 bloques en backend/src/domain/slots.ts"
Task: "T047 entidades en backend/src/infrastructure/persistence/"
Task: "T048 puertos en backend/src/application/ports/reservations.ts"
```

## Parallel Example: User Story 3

```bash
Task: "T056 listas en backend/tests/integration/myReservations.test.ts"
Task: "T057 cancelación en backend/tests/integration/cancelReservation.test.ts"
Task: "T058 panel en frontend/tests/myReservations.test.tsx"
```

El trabajo paralelo escribe archivos distintos, pero las pruebas de integración se ejecutan en
serie porque comparten `reservas_test`.

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Setup y Foundational.
2. US1: validar sola.
3. US2: validar, en especial T042.
4. **Detenerse y validar** el MVP. La spec define el MVP como las Historias 1 y 2.

### Incremental Delivery

Base → US1 (acceso) → US2 (MVP) → US3 (Mis Reservas) → Polish.

---

## Notes

- Las tareas de prueba se completan cuando fallan por la razón esperada; pasan al terminar la historia.
- Si una tarea revela una contradicción con la spec, detenerse y pedir actualizar `spec.md`.

## Phase 7: Convergence

- [X] T067 Eliminar las importaciones de `infrastructure` en `backend/src/presentation/` (`auth/auth.controller.ts`, `auth/auth.module.ts`, `reservations/reservations.module.ts`), moviendo el cableado de módulos a la raíz de composición, sin cambiar el comportamiento y con todas las pruebas en verde per plan: Structure Decision (contradicts)
- [ ] T068 Cronometrar con una persona el registro y la primera reserva (menos de 2 minutos) y registrar ese resultado y el de SC-002 en `specs/001-court-booking/quickstart.md` per T066, SC-001 (partial)
- [X] T069 Documentar en `specs/001-court-booking/contracts/openapi.yaml` y `specs/001-court-booking/contracts/ui.md` la respuesta de rutas inexistentes (404) y cuerpos demasiado grandes (413), decidir su código de error y probar el 413 en `backend/tests/integration/errors.test.ts` per plan: contracts, Constitution IV (partial)

## Phase 8: User Story 2 - Cambio: una reserva por cancha (Priority: P1)

**Goal**: Aplicar la clarificación 2026-12-02: como máximo una reserva no cancelada y no terminada
por cancha y usuario (FR-014), con aviso y bloqueo en la grilla (FR-021). Sin migración.

**Independent Test**: Con una reserva no terminada en una cancha, reservar esa cancha en otra
fecha se rechaza con `USER_COURT_TAKEN` y su grilla muestra el aviso; otra cancha a otra hora se
puede reservar; tras cancelar, o cuando termina la hora, la cancha vuelve a estar disponible.

### Tests for the change ⚠️

- [X] T070 [P] [US2] En `backend/tests/integration/createReservation.test.ts`, reemplazar "permite reservas consecutivas independientes" por: consecutiva en la misma cancha → 409 `USER_COURT_TAKEN` con "Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva"; misma cancha otro día → 409; otra cancha a otra hora → 201. Separar "el siguiente bloque de hoy y el último día del horizonte" en dos canchas distintas. Agregar: tras cancelar → 201; reserva a las 14:00 con reloj a las 14:20 → la cancha sigue bloqueada; con reloj a las 15:00 → 201
- [X] T071 [P] [US2] En `backend/tests/integration/collisions.test.ts`, esperar `USER_COURT_TAKEN` al repetir la propia reserva; agregar 10 reservas simultáneas del mismo usuario en la misma cancha a horas distintas → 1 × 201 y 9 × 409 `USER_COURT_TAKEN`, con 1 fila activa; y precedencia: si el usuario tiene una reserva en la cancha 1 y otro usuario ocupa la cancha 1 a las 19:00, reservar la cancha 1 a las 19:00 → `USER_COURT_TAKEN`
- [X] T072 [P] [US2] En `backend/tests/integration/availability.test.ts`, probar `myReservation`: `null` sin reservas; `{ date, startTime, endTime }` al consultar cualquier fecha si hay una reserva propia no terminada en esa cancha; `null` si está cancelada, ya terminó, es de otra cancha o es de otro usuario
- [X] T073 [P] [US2] En `frontend/tests/court.test.tsx`, agregar `myReservation: null` al helper `grid` y probar que con `myReservation` aparece el aviso "Ya tienes una reserva en esta cancha (2026-12-03, 18:00–19:00). Cancélala en Mis Reservas para hacer una nueva" con enlace a `/mis-reservas`, todos los bloques quedan deshabilitados y conservan "Disponible"/"Reservado"; y que un 409 `USER_COURT_TAKEN` al confirmar muestra su mensaje

### Implementation for the change

- [X] T074 [US2] Agregar `USER_COURT_TAKEN` (409, "Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva") en `backend/src/domain/errors.ts`
- [X] T075 [US2] En `backend/src/application/ports/reservations.ts`, hacer que `create` reciba `now: ClubTime` y documente los tres conflictos en orden, y agregar `activeOnCourt(userId, courtId, now): Promise<Slot | null>` (reserva `active` con `(date, start_hour) >= ahora`)
- [X] T076 [US2] En `backend/src/infrastructure/persistence/reservation.repository.ts`, iniciar la transacción de `create` con `SELECT id FROM app_user WHERE id = $1 FOR UPDATE`, comprobar en orden `USER_COURT_TAKEN` (cancha propia no terminada), `USER_SLOT_TAKEN` y `COURT_TAKEN`, reclasificar un `23505` con el mismo orden (research.md R11) e implementar `activeOnCourt`
- [X] T077 [US2] Pasar `now` a `create` en `backend/src/application/createReservation.ts` y devolver `myReservation` (`{ date, startTime, endTime }` o `null`) en `backend/src/application/getAvailability.ts`
- [X] T078 [US2] Agregar `myReservation` al tipo de `frontend/src/hooks/useAvailability.ts`; en `frontend/src/pages/CourtPage.tsx` mostrar el aviso con enlace a `/mis-reservas` (contracts/ui.md) y en `frontend/src/components/SlotGrid.tsx` aceptar una propiedad que deshabilite todos los bloques sin cambiar sus etiquetas
- [X] T079 Ejecutar pruebas, tipos y compilaciones de `backend/` y `frontend/`, y el paso 4 de la validación manual de `specs/001-court-booking/quickstart.md`

**Checkpoint**: La regla de una reserva por cancha funciona y el resto de las pruebas sigue en verde

### Dependencies (Phase 8)

- T070–T073 primero; deben fallar por la regla nueva, no por errores de compilación.
- T074 → T075 → T076 → T077 en serie (cada una usa la anterior); T078 depende solo del contrato.
- T079 al final.

```bash
Task: "T070 createReservation.test.ts"
Task: "T071 collisions.test.ts"
Task: "T072 availability.test.ts"
Task: "T073 frontend/tests/court.test.tsx"
```

## Phase 9: User Story 2 - Cambio: horario de reservas 07:00–24:00 (Priority: P1)

**Goal**: Aplicar la clarificación 2026-12-03 y la constitución 2.0.0: la grilla tiene 17 bloques
(07:00–08:00 … 23:00–24:00) y una reserva antes de las 07:00 se rechaza con
`OUTSIDE_BOOKING_HOURS` (FR-008, FR-022, research.md R12).

**Independent Test**: La grilla de cualquier fecha muestra 17 bloques, el primero 07:00–08:00;
reservar a las 06:00 responde 400 con "Solo se puede reservar de 07:00 a 24:00"; un `INSERT`
directo con `start_hour = 6` lo rechaza la base.

### Tests for the change ⚠️

- [X] T080 [P] [US2] En `backend/tests/unit/slots.test.ts`, esperar de `buildBlocks` 17 bloques, de `07:00`–`08:00` a `23:00`–`24:00`, y localizar los bloques por `startTime` en vez de por índice; probar que `assertBookable` rechaza `06:00` y `00:00` con `OUTSIDE_BOOKING_HOURS` y mensaje "Solo se puede reservar de 07:00 a 24:00", también hoy a las 05:00 con el reloj a las 14:20 (gana sobre `PAST_BLOCK`) y a hoy + 8 a las 00:00 (gana sobre `DATE_OUT_OF_RANGE`)
- [X] T081 [US2] En `backend/tests/integration/availability.test.ts` (después de T072, mismo archivo), esperar 17 bloques con el primero `07:00` y buscar el bloque de las 14:00 por `startTime` en vez de `blocks[14]`
- [X] T082 [US2] En `backend/tests/integration/createReservation.test.ts` (después de T070, mismo archivo), buscar el bloque reservado por `startTime` en vez de `blocks[14]`; cambiar el caso `{ date: '2026-12-09', startTime: '00:00' }` a `'07:00'` para que siga probando `DATE_OUT_OF_RANGE`; agregar `05:00` y `06:00` → 400 `OUTSIDE_BOOKING_HOURS` sin crear filas, y `07:00` de mañana → 201
- [X] T083 [US2] En `backend/tests/integration/collisions.test.ts` (después de T071, mismo archivo), agregar a "la base rechaza por sí sola" un `INSERT` directo con `start_hour = 6` que falla con `ck_reservation_start_hour`
- [X] T084 [US2] En `frontend/tests/court.test.tsx` (después de T073, mismo archivo), generar en el helper `grid` 17 bloques desde las 07:00, esperar 17 botones y ningún bloque `06:00`, y cambiar el bloque reservado `05:00–06:00` del caso de fecha por `08:00–09:00`

### Implementation for the change

- [X] T085 [US2] Agregar `OUTSIDE_BOOKING_HOURS` (400, "Solo se puede reservar de 07:00 a 24:00") en `backend/src/domain/errors.ts` (después de T074, mismo archivo)
- [X] T086 [US2] En `backend/src/domain/slots.ts`, definir una sola constante de horario (apertura 7, cierre 24), generar con ella los bloques de `buildBlocks` y hacer que `assertBookable` rechace con `OUTSIDE_BOOKING_HOURS` un inicio antes de la apertura, antes de comprobar `PAST_BLOCK` y `DATE_OUT_OF_RANGE`; el DTO sigue aceptando `^([01][0-9]|2[0-3]):00$`
- [X] T087 [P] [US2] Crear `db/migrations/0004BookingHours.ts`: `up` elimina `reservation_start_hour_check` y agrega `ck_reservation_start_hour CHECK (start_hour BETWEEN 7 AND 23) NOT VALID`; `down` lo revierte a `CHECK (start_hour BETWEEN 0 AND 23)`. Registrarla en `db/dataSource.ts` y ejecutar `npm --prefix db run migrate` y `npm --prefix db run migrate:test`
- [X] T088 Ejecutar pruebas, tipos y compilaciones de `backend/` y `frontend/`, comprobar en el navegador que la grilla empieza a las 07:00 y ejecutar los pasos 2 y 4 de la validación manual de `specs/001-court-booking/quickstart.md`

**Checkpoint**: El horario de 07:00 a 24:00 funciona junto con la regla de una reserva por cancha

### Dependencies (Phase 9)

- Phase 9 comparte archivos con Phase 8: T081–T085 van después de su par de Phase 8 (T072, T070, T071, T073, T074). Lo más simple es completar Phase 8 hasta T078 y luego Phase 9.
- T080 y T087 no comparten archivos con nada pendiente y pueden adelantarse.
- T085 → T086 en serie. El frontend no necesita código nuevo: dibuja los bloques que envía el servidor; T084 lo comprueba.
- T079 y T088 pueden ejecutarse juntas, una sola vez, al final.

```bash
Task: "T080 backend/tests/unit/slots.test.ts"
Task: "T087 db/migrations/0004BookingHours.ts"
```

## Phase 10: User Story 2 - Cambio: confirmación tras reservar (Priority: P1)

**Goal**: Aplicar la clarificación 2026-12-03: tras reservar se muestra "Reserva confirmada: …" en
verde en lugar del aviso, y el aviso de cancha reservada pasa a tono informativo (FR-010, FR-021,
research.md R13). Solo frontend: la API ya devuelve la reserva creada.

**Independent Test**: Reservar un bloque muestra "Reserva confirmada: Cancha (nombre), fecha,
inicio–fin" sin ningún mensaje de error ni el aviso; al cambiar de fecha desaparece y aparece el
aviso "Tu reserva en esta cancha: …".

### Tests for the change ⚠️

- [X] T089 [US2] En `frontend/tests/court.test.tsx`: en "reserva tras confirmar y recarga la grilla", responder al `POST` con una reserva real (`{ id, courtName: 'Cancha Azogues', date: '2026-12-01', startTime: '15:00', endTime: '16:00', cancellable: true }`), devolver la grilla recargada con `myReservation` de esa reserva y esperar "Reserva confirmada: Cancha Azogues, 2026-12-01, 15:00–16:00", sin `role="alert"` ni el texto "Tu reserva en esta cancha"; luego cambiar la fecha a `2026-12-03` y esperar que desaparezca la confirmación y aparezca el aviso. En la prueba del aviso, esperar "Tu reserva en esta cancha: 2026-12-03, 18:00–19:00. Para elegir otro horario, cancélala en Mis Reservas", con enlace a `/mis-reservas`

### Implementation for the change

- [X] T090 [US2] En `frontend/src/pages/CourtPage.tsx`, guardar en estado la reserva que devuelve `POST /reservations` y, mientras exista, mostrar en verde (`role="status"`) "Reserva confirmada: {courtName}, {date}, {startTime}–{endTime}" en lugar del aviso; borrarla al cambiar de fecha. Cambiar el aviso de FR-021 a "Tu reserva en esta cancha: {date}, {startTime}–{endTime}. Para elegir otro horario, cancélala en Mis Reservas", en ámbar, con enlace a `/mis-reservas` (contracts/ui.md)
- [X] T091 Ejecutar pruebas, tipos y build de `frontend/`, y en el navegador reservar un bloque y comprobar la confirmación sin mensajes de error, y el aviso informativo al cambiar de fecha (paso 4 de `specs/001-court-booking/quickstart.md`)

**Checkpoint**: Reservar muestra una confirmación clara; el aviso ya no se lee como un error

### Dependencies (Phase 10)

T089 → T090 → T091, en serie: T089 y T090 dependen del mismo comportamiento y T091 verifica ambos.
