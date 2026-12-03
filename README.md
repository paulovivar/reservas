# Reservas de Fútbol

Aplicación web para reservar canchas de fútbol por bloques de 1 hora. Los usuarios se registran,
eligen una de las 5 canchas y una fecha, ven qué horarios están libres, reservan y gestionan sus
reservas desde "Mis Reservas".

- **Canchas:** Azogues, Cuenca, Biblian, Cañar y Loja (catálogo fijo).
- **Horario:** de 07:00 a 24:00, en 17 bloques de 1 hora, hasta 7 días por adelantado.
- **Sin reservas dobles:** dos personas nunca obtienen la misma cancha a la misma hora, aunque
  confirmen al mismo tiempo.
- **Límites por usuario:** una reserva no terminada por cancha y una por horario.

Stack: React 19 + Tailwind CSS 4 (frontend), NestJS 12 (backend), PostgreSQL 17 con TypeORM
(base de datos en Docker), todo en TypeScript.

> Este proyecto está preparado para **desarrollo local**. No incluye configuración de despliegue
> a producción.

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| [Node.js](https://nodejs.org/) | 26 (la versión con la que se probó) | Backend, frontend y migraciones |
| npm | La que trae Node.js | Instalar dependencias |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Reciente, **en ejecución** | PostgreSQL |
| Git | Cualquiera | Clonar el repositorio |

Puertos que deben estar libres:

| Puerto | Servicio |
|---|---|
| 5433 | PostgreSQL (contenedor). Se usa 5433 y no 5432 para no chocar con un PostgreSQL ya instalado |
| 3000 | Backend (API) |
| 5173 | Frontend |

## Puesta en marcha (primera vez)

Todos los comandos se ejecutan **desde la raíz del repositorio** y funcionan en PowerShell, en
Git Bash y en terminales de macOS o Linux, salvo donde se indica.

### 1. Clonar

```bash
git clone <url-del-repositorio> reservas
cd reservas
```

### 2. Crear los archivos de configuración

Copia los ejemplos; sus valores sirven tal cual para desarrollo local.

PowerShell:

```powershell
Copy-Item db/.env.example db/.env
Copy-Item backend/.env.example backend/.env
```

Bash (Git Bash, macOS, Linux):

```bash
cp db/.env.example db/.env
cp backend/.env.example backend/.env
```

### 3. Instalar dependencias

```bash
npm --prefix db ci
npm --prefix backend ci
npm --prefix frontend ci
```

### 4. Iniciar PostgreSQL

Con Docker Desktop abierto:

```bash
docker compose -f db/docker-compose.yml up -d --wait
```

La primera vez descarga la imagen `postgres:17`. Los datos se guardan en un volumen de Docker y se
conservan entre reinicios.

### 5. Crear las tablas y cargar las canchas

```bash
npm --prefix db run migrate
```

Debe terminar con `Canchas sembradas.`. Se puede ejecutar de nuevo sin problema: solo aplica lo
que falte.

### 6. Iniciar la aplicación

Abre **dos terminales** en la raíz del repositorio.

Terminal 1, backend:

```bash
npm --prefix backend run start:dev
```

Terminal 2, frontend:

```bash
npm --prefix frontend run dev
```

Abre **<http://localhost:5173>**, crea una cuenta en "Registrarse" y reserva.

## Uso diario

1. Abre Docker Desktop.
2. `docker compose -f db/docker-compose.yml up -d --wait`
3. `npm --prefix db run migrate`, solo si hubo cambios en `db/migrations/`.
4. Backend y frontend, cada uno en su terminal, como en el paso 6.

Para detener: `Ctrl+C` en cada terminal y luego:

```bash
docker compose -f db/docker-compose.yml stop
```

## Pruebas

Las pruebas del backend usan una base de datos aparte, `reservas_test`, que se vacía en cada
prueba. **Nunca** se ejecutan contra `reservas`: el código se niega si la base no termina en
`_test`.

Una sola vez, con PostgreSQL en marcha:

```bash
docker compose -f db/docker-compose.yml exec postgres createdb -U reservas reservas_test
npm --prefix db run migrate:test
```

Después, cuando quieras:

```bash
npm --prefix backend test
npm --prefix frontend test
```

Para comprobar los tipos de TypeScript:

```bash
npm --prefix db run typecheck
npm --prefix backend run typecheck
npm --prefix frontend run typecheck
```

Las pruebas no necesitan que el backend ni el frontend estén corriendo: levantan su propio
servidor en un puerto libre.

## Variables de entorno

| Archivo | Variable | Uso |
|---|---|---|
| `db/.env` y `backend/.env` | `DATABASE_URL` | Base de la aplicación |
| `db/.env` y `backend/.env` | `TEST_DATABASE_URL` | Base de las pruebas; debe terminar en `_test` |
| `backend/.env` | `SESSION_SECRET` | Firma de las cookies de sesión. Cámbialo por un valor largo y aleatorio fuera de tu equipo |

Los archivos `.env` no se suben al repositorio.

## Estructura

```text
db/          PostgreSQL en Docker, migraciones y carga de las 5 canchas
backend/     API NestJS
  src/domain/          reglas puras: horario, bloques, errores
  src/application/     casos de uso y puertos
  src/infrastructure/  TypeORM, sesiones, hash de contraseñas, reloj
  src/presentation/    controladores, validación y manejo de errores
frontend/    React + Vite + Tailwind CSS
specs/       especificación, plan, contratos y tareas (Spec Kit)
```

## API

Todas las rutas empiezan por `/api`. El contrato completo está en
[`specs/001-court-booking/contracts/openapi.yaml`](specs/001-court-booking/contracts/openapi.yaml).

| Método | Ruta | Sesión | Qué hace |
|---|---|---|---|
| POST | `/auth/register` | No | Crea una cuenta e inicia sesión |
| POST | `/auth/login` | No | Inicia sesión |
| POST | `/auth/logout` | No | Cierra la sesión |
| GET | `/auth/me` | Sí | Usuario actual |
| GET | `/courts` | No | Las 5 canchas |
| GET | `/courts/{id}/availability?date=AAAA-MM-DD` | Sí | 17 bloques de la fecha y tu reserva en esa cancha |
| GET | `/reservations` | Sí | Tus reservas futuras e historial |
| POST | `/reservations` | Sí | Reserva `{ courtId, date, startTime: "HH:00" }` |
| DELETE | `/reservations/{id}` | Sí | Cancela una reserva que aún no empezó |

Los errores responden `{ code, message }`, con un mensaje en español listo para mostrar.

## Reglas principales

- Bloques de 1 hora que empiezan en punto, de 07:00 a 24:00, en la hora de Ecuador continental
  (`America/Guayaquil`).
- Solo se reserva desde ahora hasta 7 días después; el bloque en curso ya no se puede reservar.
- Una reserva por cancha mientras no termine y una por horario. Para reservar otra vez la misma
  cancha hay que cancelar la anterior o esperar a que termine.
- Las reservas se cancelan desde "Mis Reservas" antes de que empiecen.
- La sesión expira tras 24 horas sin actividad.
- Tras 5 intentos fallidos de ingreso con el mismo correo, se bloquea 15 minutos.

## Solución de problemas

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `failed to connect to the docker API` | Docker Desktop no está abierto | Ábrelo y espera a que diga que está en ejecución |
| `port is already allocated` al iniciar PostgreSQL | Otro programa usa el 5433 | Libéralo, o cambia `5433` en `db/docker-compose.yml` y en los dos `.env` |
| El backend no arranca: `EADDRINUSE :3000` | Ya hay un backend corriendo | Ciérralo o usa ese |
| `Falta la variable de entorno …` | No se copiaron los `.env` | Repite el paso 2 |
| La página muestra "Ocurrió un problema…" | El backend no está corriendo o no llega a la base | Revisa la terminal del backend y que PostgreSQL esté en marcha |
| Error de conexión en las pruebas o `database "reservas_test" does not exist` | Falta la base de pruebas | Ejecuta los dos comandos de "Una sola vez" en Pruebas |
| `createdb: database "reservas_test" already exists` | Ya estaba creada | Nada; continúa con `migrate:test` |

Para **borrar todos los datos** y empezar de cero (no se puede deshacer):

```bash
docker compose -f db/docker-compose.yml down -v
```

Después repite los pasos 4 y 5, y la creación de `reservas_test` si usas las pruebas.

## Documentación del proyecto

El proyecto se construyó con desarrollo guiado por especificación (Spec Kit):

- [Constitución](.specify/memory/constitution.md): principios que no se negocian.
- [Especificación](specs/001-court-booking/spec.md): qué hace la aplicación y por qué.
- [Plan](specs/001-court-booking/plan.md) e [investigación](specs/001-court-booking/research.md):
  decisiones técnicas.
- [Modelo de datos](specs/001-court-booking/data-model.md) y
  [contratos](specs/001-court-booking/contracts/).
- [Guía de validación](specs/001-court-booking/quickstart.md): pruebas y comprobaciones manuales.
