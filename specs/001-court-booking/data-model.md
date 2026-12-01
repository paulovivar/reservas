# Data Model: Reserva de Canchas de Fútbol

**Fecha**: 2026-12-01 | **Spec**: [spec.md](./spec.md) | **Decisiones**: [research.md](./research.md)

## app_user (Usuario)

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | `uuid` | PK, `gen_random_uuid()` |
| `email` | `varchar(254)` | NOT NULL, UNIQUE; se guarda sin espacios extremos y en minúsculas |
| `password_hash` | `text` | NOT NULL; nunca sale del backend |
| `created_at` | `timestamptz` | NOT NULL, `now()` |

Validación: correo con formato válido; contraseña de 8 caracteres o más (FR-002).

## court (Cancha)

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | `smallint` | PK, valor fijo |
| `name` | `varchar(50)` | NOT NULL, UNIQUE |

Semilla idempotente: 1 Cancha Azogues, 2 Cancha Cuenca, 3 Cancha Biblian, 4 Cancha Cañar,
5 Cancha Loja. `CHECK (id BETWEEN 1 AND 5)` refuerza el catálogo cerrado (FR-006). No hay
operaciones de escritura desde la aplicación.

## reservation (Reserva)

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | `uuid` | PK, `gen_random_uuid()` |
| `user_id` | `uuid` | NOT NULL, FK → `app_user.id` |
| `court_id` | `smallint` | NOT NULL, FK → `court.id` |
| `date` | `date` | NOT NULL, fecha local del club |
| `start_hour` | `smallint` | NOT NULL, `CHECK (start_hour BETWEEN 0 AND 23)` |
| `status` | `varchar(10)` | NOT NULL, `'active'` por defecto, `CHECK (status IN ('active','cancelled'))` |
| `created_at` | `timestamptz` | NOT NULL, `now()` |

El fin no se guarda: siempre es `start_hour + 1` (FR-012); la hora 23 termina a las 24:00.

| Índice | Definición | Regla |
|---|---|---|
| `ux_reservation_court_slot` | UNIQUE `(court_id, date, start_hour)` WHERE `status = 'active'` | FR-011 |
| `ux_reservation_user_slot` | UNIQUE `(user_id, date, start_hour)` WHERE `status = 'active'` | FR-014 |

El primero también sirve a la consulta de la grilla y el segundo a "Mis Reservas".

### Validación al crear, en orden

1. Cancha del catálogo → `INVALID_COURT` (400).
2. Fecha válida y hora `HH:00`, sin campos adicionales → `VALIDATION_ERROR` (400).
3. El bloque no ha iniciado → `PAST_BLOCK` (400).
4. Fecha ≤ hoy + 7 días → `DATE_OUT_OF_RANGE` (400).
5. El usuario está libre en ese horario → `USER_SLOT_TAKEN` (409).
6. La cancha está libre → `COURT_TAKEN` (409).

Los pasos 5 y 6 y el `INSERT` van en una transacción; los índices cubren la concurrencia.

### Estados

```text
(crear) → active ──cancelar, si el bloque no ha iniciado──→ cancelled (final)
```

Las vistas se derivan comparando con el reloj del club; no se guardan:

| Condición (reserva activa) | Lista | Cancelable |
|---|---|---|
| `(date, start_hour) > ahora` | Futuras | Sí |
| `(date, start_hour) = ahora` (en curso) | Futuras | No |
| `(date, start_hour) < ahora` | Historial | No |

Las canceladas no aparecen (FR-018). La cancelación es un único `UPDATE` condicionado a dueño,
estado activo y bloque no iniciado; si no afecta filas, se consulta la causa para el error.

## login_attempt (Control de intentos)

| Columna | Tipo | Reglas |
|---|---|---|
| `email` | `varchar(254)` | PK, normalizado; sin FK (incluye correos no registrados) |
| `failed_count` | `smallint` | NOT NULL, `CHECK (failed_count BETWEEN 1 AND 5)` |
| `locked_until` | `timestamptz` | NULL si no hay bloqueo |

| Evento | Efecto |
|---|---|
| Intento sin bloqueo | `failed_count + 1`; si llega a 5, `locked_until = ahora + 15 min` |
| Intento con bloqueo vigente | Sin cambios; 429 |
| Intento con bloqueo vencido | `failed_count = 1`, `locked_until = NULL` |
| Contraseña correcta, sin bloqueo previo | Se borra la fila |

## user_session (infraestructura de sesión)

Tabla de `connect-pg-simple`: `sid varchar` PK, `sess json` NOT NULL, `expire timestamp(6)` NOT NULL
con índice. La crea una migración; la aplicación no la modifica directamente.
