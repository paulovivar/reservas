import { QueryFailedError } from 'typeorm';

/** Nombre de la restricción única violada, o undefined si el error es otro. */
export const violatedUnique = (error: unknown): string | undefined => {
  if (!(error instanceof QueryFailedError)) return undefined;
  const { code, constraint } = error.driverError as { code?: string; constraint?: string };
  return code === '23505' ? (constraint ?? '') : undefined;
};
