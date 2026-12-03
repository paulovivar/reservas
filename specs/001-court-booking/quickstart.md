# Quickstart: validar la Reserva de Canchas

Guía para ejecutar y comprobar la funcionalidad **una vez implementada**. Detalles en
[data-model.md](./data-model.md), [openapi.yaml](./contracts/openapi.yaml) y
[ui.md](./contracts/ui.md).

## Requisitos

- Node.js 26 y npm
- Docker Desktop **en ejecución**
- Puertos libres: 5433 (PostgreSQL), 3000 (backend), 5173 (frontend)

## Preparación

Desde la raíz del repositorio:

1. Copiar `db/.env.example` a `db/.env` y `backend/.env.example` a `backend/.env`.
2. Instalar dependencias: `npm --prefix db install`, `npm --prefix backend install`,
   `npm --prefix frontend install`.
3. Iniciar PostgreSQL: `docker compose -f db/docker-compose.yml up -d --wait`.
4. Migrar y sembrar: `npm --prefix db run migrate`.
5. Iniciar, cada uno en su terminal: `npm --prefix backend run start:dev` y
   `npm --prefix frontend run dev`.
6. Abrir `http://localhost:5173`.

## Pruebas automáticas

1. Una sola vez, crear la base de pruebas:
   `docker compose -f db/docker-compose.yml exec postgres createdb -U reservas reservas_test`.
2. Migrarla: `npm --prefix db run migrate:test`.
3. Ejecutar `npm --prefix backend test` y `npm --prefix frontend test`.

Resultado esperado: todas pasan, incluidas:

| Prueba | Resultado esperado | Criterio |
|---|---|---|
| 50 usuarios reservan a la vez el mismo bloque | 1 × 201 y 49 × 409 `COURT_TAKEN`; 1 fila activa | SC-003 |
| Un usuario reserva dos canchas a la misma hora, en simultáneo | 1 × 201 y 1 × 409 `USER_SLOT_TAKEN` | FR-014 |
| Un usuario repite su propia reserva | 409 `USER_COURT_TAKEN` | research R11 |
| Con una reserva no terminada en Loja, reservar Loja otro día | 409 `USER_COURT_TAKEN` | FR-014 |
| 10 reservas simultáneas del mismo usuario en la misma cancha, horas distintas | 1 × 201 y 9 × 409 `USER_COURT_TAKEN` | FR-014 |
| Tras cancelar, o con la reserva ya terminada, reservar Loja otra vez | 201 | FR-014 |
| Reloj a las 14:20 con reserva en Loja a las 14:00 | Loja sigue bloqueada hasta las 15:00 | FR-014 |
| Grilla de cualquier fecha | 17 bloques, de 07:00 a 23:00 | FR-008 |
| Reservar a las 05:00 o a las 06:00 | 400 `OUTSIDE_BOOKING_HOURS` | FR-022 |
| `INSERT` directo con `start_hour = 6` | La base lo rechaza (`ck_reservation_start_hour`) | research R12 |
| Grilla de una cancha con reserva propia | `myReservation` con fecha y hora | FR-021 |
| Frontend: confirmar una reserva | "Reserva confirmada: …" en verde, sin el aviso; al cambiar de fecha, el aviso informativo | FR-010 |
| `10:30`, bloque pasado, bloque en curso, hoy + 8 | 400 en todos | SC-004 |
| Listar y cancelar reservas de otro usuario | No aparecen; 404 al cancelar | SC-005 |
| Error interno forzado | 500 con mensaje genérico, sin traza | SC-006 |
| Reloj a las 14:20 y a las 15:00 | Futuras sin cancelar; luego historial | FR-015 |
| 20 ingresos fallidos simultáneos con un correo | 5 × 401 y 15 × 429 | FR-020 |
| Contraseña correcta durante y después del bloqueo | 429; tras 15 min, 200 | FR-020 |
| 24 h sin actividad; actividad a las 23 h | 401; la sesión continúa | FR-003 |

## Validación manual

1. **Historia 1**: registrarse, cerrar sesión e ingresar. Sin sesión, abrir `/mis-reservas` → lleva
   a `/ingreso`. La lista de canchas sí se ve sin sesión.
2. **Historia 2**: abrir una cancha y contar 17 bloques, de 07:00–08:00 a 23:00–24:00; los de horas pasadas de hoy se ven en gris
   con su etiqueta. Reservar un bloque de mañana → pasa a "Reservado". El calendario no permite más
   de 7 días.
3. **Colisión**: con dos usuarios en dos navegadores en la misma grilla, reservar el mismo bloque →
   el segundo ve "La cancha ya fue reservada en este horario" y la grilla se actualiza.
4. **Una por cancha**: reservar en una cancha → "Reserva confirmada: …" en verde, sin mensajes de
   error; abrir su grilla en otra fecha → aviso informativo con la reserva y bloques no
   seleccionables; otra cancha a otra hora → se puede reservar. Cancelar en
   "Mis Reservas" → la cancha vuelve a permitir reservar.
5. **Historia 3**: cancelar en "Mis Reservas" → pide confirmación, desaparece y el bloque vuelve a
   "Disponible".
6. **SC-001 y SC-002**: cronometrar registro + primera reserva (< 2 min) y la carga de la grilla
   (< 2 s). **SC-007** requiere usuarios de prueba y no se automatiza.
