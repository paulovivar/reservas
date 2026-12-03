# Implementation Plan: Reserva de Canchas de Fútbol

**Branch**: `001-court-booking` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-court-booking/spec.md`

## Summary

Aplicación web para registrarse, consultar la disponibilidad de 5 canchas fijas en bloques de
1 hora, reservar sin colisiones y gestionar las reservas propias. Frontend React y API NestJS con
sesiones en servidor. La regla crítica combina una transacción con dos índices únicos parciales en
PostgreSQL: uno por cancha y bloque, otro por usuario y bloque. Cada usuario tiene como máximo una
reserva no terminada por cancha; como depende de la hora, se garantiza bloqueando la fila del
usuario durante la creación (research R11), sin migración. El horario de reservas es 07:00–24:00 (17
bloques), definido en una sola constante del dominio y reforzado en la base (research R12). Tras
reservar, la página de cancha confirma con los datos de la respuesta, sin cambios en la API
(research R13). Todas las reglas de tiempo se evalúan en el servidor con la hora local del club.

## Technical Context

**Language/Version**: TypeScript 6.0.x sobre Node.js 26

**Primary Dependencies**: NestJS 12, TypeORM 1.1 + `pg`, `class-validator`/`class-transformer`,
`express-session` + `connect-pg-simple`; React 19, React Router 8, Vite 8, Tailwind CSS 4

**Storage**: PostgreSQL 17 en Docker Compose; migraciones y semilla TypeORM en `/db`

**Testing**: Vitest 5 (con `unplugin-swc` en backend), Supertest contra PostgreSQL real, React
Testing Library

**Target Platform**: Navegadores modernos; backend Node.js en entorno de desarrollo local

**Project Type**: Aplicación web (frontend + backend + base de datos)

**Performance Goals**: Grilla visible en menos de 2 s (SC-002); 50 reservas simultáneas sobre un
bloque con exactamente 1 éxito (SC-003)

**Constraints**: Zona `America/Guayaquil` (research R3); sesión de 24 h por inactividad;
sin servicios externos; mensajes en español

**Scale/Scope**: 5 canchas × 17 bloques × 8 días = 680 bloques reservables; 5 vistas y 9 operaciones.
La spec no fija usuarios concurrentes; se dimensiona para un solo club

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Antes | Después |
|---|---|---|---|
| I. Catálogo Cerrado | Semilla en `/db` y `CHECK` de 5 ids; API de canchas de solo lectura; cancha desconocida → 400 | PASS | PASS |
| II. Prevención de Colisiones | Validación + `INSERT` en transacción; índices únicos parciales; 409; `HH:00` obligatorio; horario 07:00–24:00 con 400 fuera de él y `CHECK` 7–23; pruebas de concurrencia en PostgreSQL real. El límite por cancha (no es una colisión de cancha) se serializa por usuario | PASS | PASS |
| III. Autenticación Obligatoria | Guard de sesión en disponibilidad y reservas; 401; toda consulta filtra por el usuario de la sesión | PASS | PASS |
| IV. Errores y HTTP Semántico | Filtro global `{ code, message }` sin trazas; catálogo único de mensajes; 404 y 429 adicionales | PASS con justificación | PASS con justificación |
| V. Simplicidad | Cuatro carpetas de capas; sin librerías de estado, calendario ni hash; solo lo que pide la spec | PASS | PASS |
| Stack y estructura | Solo `/frontend`, `/backend`, `/db` como directorios nuevos | PASS | PASS |
| Estilo | React funcional; clases solo en backend; reglas de tiempo en funciones puras | PASS | PASS |

Sin violaciones injustificadas ni `NEEDS CLARIFICATION` pendientes. La lectura de 404/429 se registra
en *Complexity Tracking*.

## Project Structure

### Documentation (this feature)

```text
specs/001-court-booking/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── openapi.yaml
│   └── ui.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Lo crea /speckit-tasks
```

### Source Code (repository root)

```text
.gitignore
db/
├── docker-compose.yml
├── package.json
├── .env.example
├── dataSource.ts
├── migrate.ts               # migra y luego siembra
├── migrations/
└── seeds/
    └── courts.ts

backend/
├── src/
│   ├── main.ts
│   ├── *.module.ts          # raíz de composición: único cableado de capas
│   ├── domain/              # funciones puras (bloques, fechas) y errores de dominio
│   ├── application/         # casos de uso y puertos (Clock, repositorios)
│   ├── infrastructure/      # TypeORM, sesiones, scrypt, reloj del sistema
│   └── presentation/        # controladores, DTOs, guard, filtro de errores
└── tests/
    ├── unit/
    └── integration/

frontend/
├── src/
│   ├── main.tsx
│   ├── api/                 # envoltorio de fetch
│   ├── hooks/
│   ├── components/
│   └── pages/
└── tests/
```

**Structure Decision**: Tres paquetes npm independientes, según la constitución. En backend, las
dependencias apuntan hacia adentro: `presentation` e `infrastructure` → `application` → `domain`.
`domain` no importa NestJS ni TypeORM. Los puertos se limitan a lo que cada caso de uso necesita.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| HTTP 404, 413 y 429, no enumerados en el Principio IV | 413 es el código semántico de un cuerpo demasiado grande; 404 oculta si una reserva ajena existe; 429 es el código semántico del bloqueo (FR-020). Se lee la lista como códigos mínimos, no exhaustivos; confirmado por el usuario el 2026-12-01 para 404 y 429 | 400/401 serían posibles pero no semánticos, y 401 se confundiría con credenciales incorrectas |
| Límite por cancha garantizado por la aplicación, no por un índice | "No terminada" depende de la hora actual; ningún índice ni restricción lo expresa sin una tarea que cambie estados (research R11) | Un índice `(user_id, court_id)` bloquearía para siempre las canchas ya jugadas; un trigger usaría otro reloj |
| `package.json` propio en `/db` | Las migraciones y la semilla deben vivir en `/db` y necesitan TypeORM y `pg` | Resolverlas desde `/backend` acopla su compilación a la del backend |
