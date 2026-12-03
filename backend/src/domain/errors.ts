export const errorCatalog = {
  VALIDATION_ERROR: { status: 400, message: 'Revisa los datos ingresados' },
  INVALID_COURT: { status: 400, message: 'La cancha seleccionada no existe' },
  OUTSIDE_BOOKING_HOURS: { status: 400, message: 'Solo se puede reservar de 07:00 a 24:00' },
  PAST_BLOCK: { status: 400, message: 'No puedes reservar un horario que ya pasó' },
  DATE_OUT_OF_RANGE: { status: 400, message: 'Solo puedes reservar hasta 7 días por adelantado' },
  UNAUTHENTICATED: { status: 401, message: 'Inicia sesión para continuar' },
  INVALID_CREDENTIALS: { status: 401, message: 'Correo o contraseña incorrectos' },
  RESERVATION_NOT_FOUND: { status: 404, message: 'No encontramos esa reserva' },
  EMAIL_TAKEN: { status: 409, message: 'Este correo ya está registrado' },
  USER_COURT_TAKEN: {
    status: 409,
    message: 'Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva',
  },
  USER_SLOT_TAKEN: { status: 409, message: 'Ya tienes una reserva en este horario' },
  COURT_TAKEN: { status: 409, message: 'La cancha ya fue reservada en este horario' },
  RESERVATION_STARTED: { status: 409, message: 'No puedes cancelar una reserva que ya inició' },
  TOO_MANY_ATTEMPTS: {
    status: 429,
    message: 'Demasiados intentos fallidos. Intenta de nuevo más tarde',
  },
  INTERNAL_ERROR: { status: 500, message: 'Ocurrió un problema. Intenta de nuevo más tarde' },
} as const;

export type ErrorCode = keyof typeof errorCatalog;

export class DomainError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string = errorCatalog[code].message) {
    super(message);
    this.code = code;
  }
}
