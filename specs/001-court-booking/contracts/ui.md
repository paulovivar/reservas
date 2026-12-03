# Contrato de UI

Complementa [openapi.yaml](./openapi.yaml). Toda la interfaz está en español.

## Rutas

| Ruta | Sesión | Contenido |
|---|---|---|
| `/` | No | Lista de las 5 canchas |
| `/registro` | No | Correo y contraseña; al registrarse queda con sesión activa |
| `/ingreso` | No | Correo y contraseña |
| `/canchas/:courtId` | Sí | Calendario y grilla de 17 bloques (07:00–24:00) |
| `/mis-reservas` | Sí | Reservas futuras e historial |

Sin sesión, las rutas protegidas redirigen a `/ingreso`. Un 401 `UNAUTHENTICATED` en cualquier
acción también. Con sesión, la cabecera ofrece "Mis Reservas" y "Cerrar sesión".

## Comportamiento

- **Calendario**: `min` y `max` según `minDate` y `maxDate`. Una fecha escrita a mano fuera del
  rango no se consulta y muestra el mensaje de `DATE_OUT_OF_RANGE`.
- **Grilla**: etiqueta "Disponible" o "Reservado" según `status`. Se puede seleccionar solo si está
  disponible, `started` es falso y `myReservation` es null. Con `started` verdadero se atenúa en gris y conserva la etiqueta.
- **Cancha ya reservada** (FR-021): si `myReservation` no es null, la grilla muestra el aviso
  informativo, en ámbar y no como error: "Tu reserva en esta cancha: fecha, inicio–fin. Para elegir
  otro horario, cancélala en Mis Reservas", con enlace a `/mis-reservas`. Ningún bloque se puede
  seleccionar; las etiquetas no cambian.
- **Reservar** (FR-010): seleccionar, confirmar, crear y recargar la grilla. Con 201 se muestra en
  verde "Reserva confirmada: Cancha (nombre), fecha, inicio–fin", con los datos de la respuesta, en
  lugar del aviso de cancha reservada; desaparece al cambiar de fecha o salir de la página. Ante 409
  se muestra el mensaje de error y se recarga la grilla.
- **Cancelar**: solo si `cancellable`; pide confirmación y luego recarga las listas.
- **Listas**: cada ítem muestra cancha, fecha y hora. Sin reservas: "Aún no tienes reservas".
  Con una sola lista vacía: "No tienes reservas futuras" o "No tienes reservas pasadas".

## Mensajes (FR-013, FR-019)

| Código | HTTP | Mensaje |
|---|---|---|
| `VALIDATION_ERROR` | 400; 404 si la ruta no existe; 413 si el cuerpo es demasiado grande | Revisa los datos ingresados |
| `INVALID_COURT` | 400 | La cancha seleccionada no existe |
| `OUTSIDE_BOOKING_HOURS` | 400 | Solo se puede reservar de 07:00 a 24:00 |
| `PAST_BLOCK` | 400 | No puedes reservar un horario que ya pasó |
| `DATE_OUT_OF_RANGE` (fecha posterior al máximo) | 400 | Solo puedes reservar hasta 7 días por adelantado |
| `DATE_OUT_OF_RANGE` (fecha pasada, solo al consultar) | 400 | No puedes consultar fechas pasadas |
| `UNAUTHENTICATED` | 401 | Inicia sesión para continuar |
| `INVALID_CREDENTIALS` | 401 | Correo o contraseña incorrectos |
| `RESERVATION_NOT_FOUND` | 404 | No encontramos esa reserva |
| `EMAIL_TAKEN` | 409 | Este correo ya está registrado |
| `USER_COURT_TAKEN` | 409 | Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva |
| `USER_SLOT_TAKEN` | 409 | Ya tienes una reserva en este horario |
| `COURT_TAKEN` | 409 | La cancha ya fue reservada en este horario |
| `RESERVATION_STARTED` | 409 | No puedes cancelar una reserva que ya inició |
| `TOO_MANY_ATTEMPTS` | 429 | Demasiados intentos fallidos. Intenta de nuevo más tarde |
| `INTERNAL_ERROR` o sin conexión | 500 / — | Ocurrió un problema. Intenta de nuevo más tarde |

En el registro, `VALIDATION_ERROR` puede detallar "Ingresa un correo válido" o "La contraseña debe
tener al menos 8 caracteres".
