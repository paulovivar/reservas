# Feature Specification: Reserva de Canchas de Fútbol

**Feature Branch**: `001-court-booking`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "Autenticación de usuarios (correo + contraseña), exploración de las 5
canchas con grilla de disponibilidad de bloques de 1 hora por fecha (07:00–24:00 desde el
2026-12-03; antes, 24 bloques), creación de reservas con
re-validación anti-colisión, y panel 'Mis Reservas' con
reservas futuras, historial y cancelación. Sin pagos, sin panel de administración, sin
notificaciones externas, sin reservas multi-hora, sin matchmaking."

> **Nota de alineación con la constitución**: la descripción original listaba las canchas
> Laureles, El Poblado, Belén, Robledo y Envigado. Por decisión del usuario se usa el catálogo
> fijado en el Principio I de la constitución: Azogues, Cuenca, Biblian, Cañar y Loja.
>
> **Decisiones del usuario (2026-11-19)**: (1) se elimina la regla "un usuario solo puede tener
> una reserva activa a la vez", que contradecía el Non-Goal de reservar 2 horas mediante 2
> reservas independientes; (2) el horizonte de reserva es de 7 días.
>
> **Reemplazo (2026-12-02)**: la decisión (1) fue reemplazada por "una reserva no terminada por
> cancha" (ver *Clarifications*, sesión 2026-12-02). El Non-Goal de 2 reservas independientes ya no
> aplica en la misma cancha.

## Clarifications

### Session 2026-11-30

- Q: ¿Puede un mismo usuario reservar dos canchas distintas en el mismo horario? → A: No; se rechaza.
- Q: ¿En qué lista de "Mis Reservas" aparece una reserva mientras su hora está en curso? → A: En futuras hasta que termina, sin opción de cancelar una vez iniciada.
- Q: ¿Cómo debe verse en la grilla un bloque cuya hora ya pasó? → A: Conserva su estado real ("Disponible" o "Reservado"), atenuado en gris y no seleccionable.
- Q: ¿Tras cuánto tiempo sin actividad debe expirar la sesión? → A: 24 horas.
- Q: ¿Qué debe pasar tras varios intentos fallidos seguidos de inicio de sesión? → A: Bloqueo de 15 minutos tras 5 intentos fallidos seguidos con el mismo correo.

### Session 2026-12-02

- Q: ¿Cuándo deja una reserva de contar para el límite de una reserva por cancha? → A: Cuando termina su hora (o si se cancela); hasta entonces el usuario no puede reservar otra vez esa cancha en ninguna fecha.
- Q: ¿Sigue prohibido que un usuario reserve dos canchas distintas a la misma hora? → A: Sí; rigen ambos límites: una reserva por cancha y una por horario.
- Q: ¿Cómo debe verse la grilla de una cancha donde el usuario ya tiene una reserva no terminada? → A: Con un aviso que indica esa reserva y cómo liberarla, y sin bloques seleccionables.

### Session 2026-12-03

- Q: ¿Cómo debe mostrar la grilla las horas de 00:00 a 07:00, ahora que solo se reserva de 07:00 a 24:00? → A: No se muestran; la grilla tiene 17 bloques (07:00–08:00 … 23:00–24:00) y una reserva fuera de ese horario se rechaza.
- Q: ¿Qué debe ver el usuario justo después de reservar con éxito? → A: Una confirmación en la misma pantalla con cancha, fecha y hora; el aviso de cancha reservada pasa a tono informativo y la grilla sigue bloqueada.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registro e inicio de sesión (Priority: P1)

Una persona visitante crea una cuenta con su correo electrónico y una contraseña, y luego inicia
sesión para acceder a la disponibilidad completa y a las reservas. También puede cerrar sesión.

**Why this priority**: Sin una sesión activa no es posible ver la disponibilidad completa ni
reservar; es la puerta de entrada a todo el valor del sistema.

**Independent Test**: Registrar una cuenta nueva, cerrar sesión, iniciar sesión con las mismas
credenciales y comprobar que se accede al área privada; intentar acceder al área privada sin
sesión y comprobar que se redirige al inicio de sesión.

**Acceptance Scenarios**:

1. **Given** una persona sin cuenta, **When** se registra con un correo válido no usado y una
   contraseña que cumple la política, **Then** la cuenta se crea y queda con sesión activa.
2. **Given** un correo ya registrado, **When** alguien intenta registrarse con él, **Then** el
   registro se rechaza con el mensaje "Este correo ya está registrado".
3. **Given** un usuario registrado, **When** inicia sesión con credenciales correctas, **Then**
   accede al área privada.
4. **Given** un usuario registrado, **When** inicia sesión con una contraseña incorrecta,
   **Then** ve el mensaje "Correo o contraseña incorrectos" sin revelar cuál de los dos falló.
5. **Given** un usuario con sesión activa, **When** cierra sesión, **Then** pierde el acceso al
   área privada hasta volver a iniciar sesión.
6. **Given** un usuario con sesión activa, **When** pasan 24 horas sin actividad e intenta acceder
   al área privada, **Then** se le pide iniciar sesión de nuevo.
7. **Given** 5 intentos fallidos seguidos con el mismo correo, **When** se intenta iniciar sesión
   con ese correo durante los 15 minutos siguientes, **Then** se rechaza, aun con la contraseña
   correcta, con "Demasiados intentos fallidos. Intenta de nuevo más tarde".

---

### User Story 2 - Consultar disponibilidad y reservar un bloque (Priority: P1)

Un usuario con sesión activa elige una de las 5 canchas, selecciona una fecha en un calendario y
ve la grilla de 17 bloques de 1 hora (07:00–08:00 … 23:00–24:00), cada uno marcado como
"Disponible" o "Reservado". Elige un bloque disponible, confirma, y la reserva queda registrada.

**Why this priority**: Es el propósito central del sistema. Junto con la Historia 1 forma el MVP.

**Independent Test**: Con un usuario con sesión activa, abrir una cancha y una fecha futura,
reservar un bloque disponible y comprobar que ese bloque pasa a "Reservado" para cualquier
usuario que consulte la misma cancha y fecha.

**Acceptance Scenarios**:

1. **Given** un usuario con sesión activa, **When** abre una cancha y selecciona una fecha,
   **Then** ve exactamente 17 bloques de 1 hora, de 07:00–08:00 a 23:00–24:00, cada uno con
   estado "Disponible" o "Reservado"; no aparece ningún bloque de 00:00 a 07:00.
2. **Given** un bloque futuro "Disponible", **When** el usuario lo selecciona y confirma,
   **Then** la reserva se crea, el bloque se muestra como "Reservado" y en la misma pantalla
   aparece la confirmación "Reserva confirmada: Cancha (nombre), fecha, inicio–fin", en lugar del
   aviso de cancha reservada.
3. **Given** dos usuarios que ven el mismo bloque como "Disponible", **When** ambos confirman
   casi al mismo tiempo, **Then** solo uno obtiene la reserva y el otro ve el mensaje "La cancha
   ya fue reservada en este horario" y la grilla actualizada.
4. **Given** un usuario con una reserva no terminada en una cancha, **When** intenta reservar esa
   misma cancha en cualquier fecha u hora, **Then** se rechaza con "Ya tienes una reserva en esta
   cancha. Cancélala para hacer una nueva"; **When** reserva otra cancha en otro horario, **Then**
   la reserva se crea.
5. **Given** un bloque cuya hora de inicio ya pasó (incluido el bloque en curso), **When** el
   usuario consulta la grilla, **Then** el bloque conserva su etiqueta "Disponible" o
   "Reservado", se ve atenuado en gris y no se puede seleccionar; y si se intenta reservar igualmente, se rechaza con "No puedes reservar un horario que ya pasó".
6. **Given** una persona sin sesión activa, **When** intenta ver la grilla de disponibilidad o
   reservar, **Then** se le pide iniciar sesión.
7. **Given** el calendario, **When** el usuario intenta elegir una fecha a más de 7 días de hoy,
   **Then** la fecha no es seleccionable; y si se intenta reservar igualmente, se rechaza con
   "Solo puedes reservar hasta 7 días por adelantado".
8. **Given** un usuario con una reserva no cancelada en una fecha y hora, **When** intenta
   reservar otra cancha en esa misma fecha y hora, **Then** se rechaza con "Ya tienes una reserva
   en este horario".
9. **Given** un usuario con una reserva no terminada en una cancha, **When** abre la grilla de
   esa cancha en cualquier fecha, **Then** ve el aviso informativo "Tu reserva en esta cancha:
   fecha, inicio–fin. Para elegir otro horario, cancélala en Mis Reservas", ningún bloque es seleccionable
   y cada bloque conserva su etiqueta "Disponible" o "Reservado".

---

### User Story 3 - Mis Reservas: consultar y cancelar (Priority: P2)

Un usuario con sesión activa abre su panel "Mis Reservas" y ve dos listas: reservas futuras e
historial de reservas pasadas. Cada ítem muestra nombre de la cancha, fecha y hora. Puede
cancelar una reserva cuyo bloque no ha iniciado, previa confirmación, y el bloque vuelve a quedar
disponible.

**Why this priority**: Aporta control al usuario sobre sus reservas y permite liberar bloques
que no usará; pero el sistema ya entrega valor sin ella.

**Independent Test**: Con un usuario que tiene una reserva futura y al menos una pasada, abrir
el panel, verificar ambas listas, cancelar la futura y comprobar que desaparece de la lista y
que el bloque aparece "Disponible" en la grilla.

**Acceptance Scenarios**:

1. **Given** un usuario con reservas futuras y pasadas, **When** abre "Mis Reservas", **Then**
   ve las futuras ordenadas de la más próxima a la más lejana y el historial de la más reciente
   a la más antigua, cada ítem con cancha, fecha y hora.
2. **Given** una reserva propia cuyo bloque no ha iniciado, **When** el usuario elige cancelarla, **Then** el
   sistema pide confirmación antes de cancelar.
3. **Given** la confirmación de cancelación, **When** el usuario acepta, **Then** la reserva
   deja de estar activa, desaparece de la lista de futuras y el bloque vuelve a "Disponible".
4. **Given** una reserva del historial (pasada), **When** el usuario la ve, **Then** no tiene
   opción de cancelar.
5. **Given** un usuario sin reservas, **When** abre "Mis Reservas", **Then** ve un mensaje
   indicando que aún no tiene reservas.
6. **Given** una reserva de 14:00 a 15:00, **When** el usuario abre "Mis Reservas" a las 14:20,
   **Then** la ve en la lista de futuras sin opción de cancelar; **When** la abre a las 15:00,
   **Then** la ve en el historial.

---

### Edge Cases

- **Carrera entre usuarios**: dos confirmaciones simultáneas del mismo bloque y cancha → solo
  una tiene éxito; la otra recibe el mensaje de conflicto.
- **Grilla desactualizada**: el usuario dejó la grilla abierta y otro reservó el bloque → al
  confirmar se re-valida y se rechaza con el mensaje de conflicto.
- **Bloque en curso**: a las 14:20, el bloque 14:00–15:00 se considera transcurrido y no es
  reservable.
- **Cambio de día durante la sesión**: si el usuario confirma un bloque que pasó a ser pasado
  mientras tenía la grilla abierta, la reserva se rechaza.
- **Reserva que finaliza**: cuando termina el bloque de una reserva, esta pasa de "futuras" al
  historial.
- **Mismo usuario, mismo horario, otra cancha**: se rechaza como conflicto, aun si el usuario
  confirma ambas reservas simultáneamente (FR-014).
- **Segunda reserva en la misma cancha**: se rechaza mientras la primera no haya terminado, aun
  si el usuario confirma ambas simultáneamente; tras cancelarla o cuando termina su hora, puede
  volver a reservar esa cancha (FR-014).
- **Varios conflictos a la vez**: si un intento viola más de una regla, se informa una sola, en
  este orden: "Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva", luego "Ya
  tienes una reserva en este horario" y luego "La cancha ya fue reservada en este horario".
- **Aviso justo después de reservar**: tras una reserva exitosa no se muestra el aviso de cancha
  reservada sino la confirmación (FR-010); el aviso aparece al volver a esa cancha o al cambiar de
  fecha.
- **Reserva en curso**: cuenta para el límite hasta que termina su hora, aunque ya no se pueda
  cancelar.
- **Cancelar un bloque ya iniciado**: si el usuario intenta cancelar una reserva cuyo bloque ya
  empezó, la cancelación se rechaza, aunque la reserva siga en la lista de futuras.
- **Acceso a reservas ajenas**: un usuario que intenta ver o cancelar una reserva de otro
  recibe un rechazo sin revelar datos de esa reserva.
- **Sesión expirada**: si la sesión expira durante el flujo de reserva, se pide iniciar sesión
  de nuevo y no se crea ninguna reserva.
- **Madrugada**: un intento de reservar entre 00:00 y 07:00 (por ejemplo a las 05:00) se rechaza
  con "Solo se puede reservar de 07:00 a 24:00" (FR-022). Antes de las 07:00, la grilla de hoy
  muestra los 17 bloques como futuros.
- **Fecha lejana**: el usuario intenta reservar a más de 7 días de hoy → se rechaza (FR-013).

## Requirements *(mandatory)*

### Functional Requirements

**Autenticación**

- **FR-001**: El sistema MUST permitir registrarse con correo electrónico y contraseña.
- **FR-002**: El sistema MUST rechazar registros con un correo ya registrado o con formato
  inválido, y con contraseñas de menos de 8 caracteres.
- **FR-003**: El sistema MUST permitir iniciar sesión con correo y contraseña, y cerrar sesión. La
  sesión MUST expirar tras 24 horas sin actividad; cada acción del usuario reinicia el plazo.
- **FR-004**: El sistema MUST exigir una sesión activa para ver la grilla de disponibilidad,
  crear reservas y acceder a "Mis Reservas"; sin sesión MUST responder como no autenticado y
  la interfaz MUST dirigir al inicio de sesión.
- **FR-020**: Tras 5 intentos fallidos seguidos de inicio de sesión con el mismo correo, el sistema
  MUST rechazar durante 15 minutos desde el quinto fallo todo inicio de sesión con ese correo. Un
  inicio de sesión exitoso o el fin del bloqueo MUST reiniciar el conteo. La regla MUST aplicarse
  igual a correos no registrados, para no revelar qué cuentas existen, y MUST NOT cerrar sesiones
  ya activas.
- **FR-005**: Un usuario MUST poder ver y cancelar únicamente sus propias reservas.

**Canchas y disponibilidad**

- **FR-006**: El sistema MUST mostrar exactamente 5 canchas fijas: Cancha Azogues, Cancha
  Cuenca, Cancha Biblian, Cancha Cañar y Cancha Loja. No existe forma de crearlas, editarlas o
  eliminarlas desde la aplicación.
- **FR-007**: El usuario MUST poder seleccionar en un calendario una fecha entre hoy y 7 días
  después de hoy (inclusive) para una cancha elegida; las demás fechas no son seleccionables.
- **FR-008**: Para la cancha y fecha elegidas, el sistema MUST mostrar los 17 bloques de 1 hora
  del horario de reservas, en formato de 24 horas (07:00–08:00 … 23:00–24:00), cada uno etiquetado
  "Disponible" o "Reservado". Las horas de 00:00 a 07:00 no se muestran.
- **FR-009**: Los bloques cuya hora de inicio ya pasó (incluido el bloque en curso) MUST conservar
  su etiqueta real ("Disponible" o "Reservado"), mostrarse atenuados en gris y no ser
  seleccionables.
- **FR-021**: Si el usuario tiene una reserva no cancelada y no terminada en la cancha consultada,
  la grilla MUST mostrar un aviso informativo, no de error, con la fecha y hora de esa reserva y
  cómo liberarla ("Tu reserva en esta cancha: fecha, inicio–fin. Para elegir otro horario,
  cancélala en Mis Reservas"), y ningún
  bloque MUST ser seleccionable; las etiquetas no cambian. Cuando esa reserva termina o se
  cancela, la grilla vuelve a permitir seleccionar bloques.

**Reservas**

- **FR-010**: El usuario MUST poder seleccionar un bloque disponible y confirmar su reserva. Tras
  una reserva exitosa, la pantalla MUST mostrar la confirmación "Reserva confirmada: Cancha
  (nombre), fecha, inicio–fin", con aspecto de éxito y distinto de los errores, en lugar del aviso
  de FR-021; se mantiene hasta que el usuario cambia de fecha o sale de la pantalla.
- **FR-011**: Al confirmar, el sistema MUST re-validar que el bloque siga libre y registrar la
  reserva de forma que dos reservas nunca puedan ocupar la misma cancha en el mismo bloque, aun
  si se confirman simultáneamente. Si el bloque ya está ocupado, MUST rechazarse como conflicto
  con el mensaje "La cancha ya fue reservada en este horario".
- **FR-012**: Cada reserva MUST corresponder a exactamente un bloque de 1 hora que comienza en
  punto (HH:00); el sistema MUST rechazar cualquier otra duración o alineación.
- **FR-013**: El sistema MUST rechazar reservas cuyo bloque haya iniciado o terminado, y
  reservas con fecha posterior a 7 días después de hoy.
- **FR-022**: El horario de reservas es de 07:00 a 24:00 todos los días: el bloque más temprano
  empieza a las 07:00 y el último a las 23:00. El sistema MUST rechazar como petición inválida toda
  reserva que empiece antes de las 07:00, con el mensaje "Solo se puede reservar de 07:00 a 24:00".
- **FR-014**: Un usuario MAY tener varias reservas a la vez en canchas distintas, cada una
  independiente y con su propia confirmación. Un usuario MUST tener como máximo una reserva no
  cancelada y no terminada por cancha; un intento de reservar otra vez esa cancha, en cualquier
  fecha u hora, MUST rechazarse como conflicto, aun si se confirman simultáneamente, con el mensaje
  "Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva". Una segunda reserva no cancelada del mismo usuario en la
  misma fecha y hora MUST rechazarse como conflicto, aun si se confirman simultáneamente, con el
  mensaje "Ya tienes una reserva en este horario".

**Mis Reservas**

- **FR-015**: El sistema MUST ofrecer un panel "Mis Reservas" con dos listas: reservas futuras
  (no canceladas cuyo bloque no ha terminado, incluida la reserva en curso) e historial (no
  canceladas cuyo bloque ya terminó).
- **FR-016**: Cada ítem MUST mostrar nombre de la cancha, fecha y hora del bloque.
- **FR-017**: El usuario MUST poder cancelar una reserva propia cuyo bloque no ha iniciado, tras
  confirmar la acción; la cancelación MUST liberar el bloque inmediatamente. Una reserva cuyo
  bloque ya inició MUST mostrarse sin opción de cancelar y su cancelación MUST rechazarse.
- **FR-018**: Las reservas canceladas MUST NOT aparecer en ninguna de las dos listas.

**Errores**

- **FR-019**: Todo error MUST mostrarse al usuario como un mensaje comprensible en español, sin
  detalles técnicos.

### Key Entities

- **Usuario**: persona registrada. Atributos: correo (único), contraseña (almacenada de forma
  segura, nunca visible), fecha de registro.
- **Control de intentos de inicio de sesión**: por correo (registrado o no), cantidad de fallos
  seguidos y momento en que termina el bloqueo, si existe.
- **Cancha**: una de las 5 canchas fijas. Atributos: nombre. Inmutable.
- **Reserva**: ocupación de una cancha por un usuario en un bloque. Atributos: usuario, cancha,
  fecha, hora de inicio (HH:00; fin = inicio + 1 h), estado (activa / cancelada), fecha de
  creación. Reglas: no puede existir más de una reserva no cancelada para la misma cancha, fecha
  y hora de inicio, ni más de una reserva no cancelada del mismo usuario para la misma fecha y
  hora de inicio, ni más de una reserva no cancelada y no terminada del mismo usuario por cancha.
  Una reserva es **activa** si no fue cancelada (incluye las ya jugadas) y **no terminada** si es
  activa y su bloque aún no termina. El límite por horario usa las reservas activas y el límite por
  cancha, las no terminadas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario nuevo puede registrarse y completar su primera reserva en menos de
  2 minutos.
- **SC-002**: Un usuario con sesión activa ve la grilla de disponibilidad de una cancha y fecha
  en menos de 2 segundos.
- **SC-003**: 0 reservas duplicadas (misma cancha, fecha y hora) en pruebas de 50 intentos
  simultáneos de 50 usuarios distintos sobre el mismo bloque: exactamente 1 éxito y 49 rechazos con mensaje de conflicto.
- **SC-004**: 100% de los intentos de reservar en el pasado, en bloques no alineados, a más de
  7 días, antes de las 07:00 o en una cancha donde el usuario ya tiene una reserva no terminada son
  rechazados con un mensaje comprensible.
- **SC-005**: 100% de los intentos de ver o cancelar reservas ajenas son rechazados.
- **SC-006**: Ningún mensaje mostrado al usuario contiene trazas, códigos internos o mensajes
  técnicos.
- **SC-007**: Al menos el 90% de los usuarios de prueba completan una cancelación desde
  "Mis Reservas" en el primer intento.

## Assumptions

- Todos los horarios se interpretan en la zona horaria local del club: Ecuador continental
  (`America/Guayaquil`, UTC−5 sin horario de verano). Confirmado por el usuario el 2026-12-01.
- El bloque en curso cuenta como transcurrido: no se puede reservar ni cancelar.
- Una persona sin sesión puede ver la lista de las 5 canchas, pero no la grilla de
  disponibilidad ni las acciones de reserva ("disponibilidad completa" solo con sesión).
- Política de contraseña mínima: 8 caracteres. No se incluye recuperación de contraseña ni
  verificación de correo en esta iteración (implicarían correos, excluidos por Non-Goals).
- Se puede cancelar una reserva en cualquier momento antes de que comience su bloque.
- Las reservas canceladas se conservan internamente pero no se muestran al usuario.
- El pago se realiza presencialmente en el club; el sistema no registra pagos.
- Si existieran reservas anteriores al cambio de horario que empiezan antes de las 07:00, se
  conservan: aparecen en "Mis Reservas" y cuentan para los límites, pero la grilla no las muestra.
  Al 2026-12-03 no hay ninguna.

### Non-Goals (fuera de alcance en esta iteración)

- Pasarela de pagos integrada.
- Panel de administración para gestionar canchas.
- Notificaciones externas (correo, SMS, WhatsApp).
- Reservas de más de 1 hora continua en una sola acción. Como cada usuario tiene como máximo una
  reserva no terminada por cancha, tampoco puede jugar 2 horas seguidas en la misma cancha.
- Matchmaking, búsqueda de compañeros o torneos.
