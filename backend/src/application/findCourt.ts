import { DomainError } from '../domain/errors.js';
import type { Court, CourtRepository } from './ports/reservations.js';

export const findCourt = async (courts: CourtRepository, courtId: number): Promise<Court> => {
  const court = (await courts.list()).find(({ id }) => id === courtId);
  if (!court) throw new DomainError('INVALID_COURT');
  return court;
};
