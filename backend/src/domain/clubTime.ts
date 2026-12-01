export const CLUB_TIME_ZONE = 'America/Guayaquil';

/** Fecha (YYYY-MM-DD) y hora (0-23) en la zona del club. */
export interface ClubTime {
  date: string;
  hour: number;
}

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: CLUB_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
});

export const toClubTime = (instant: Date): ClubTime => {
  const parts = Object.fromEntries(
    formatter.formatToParts(instant).map(({ type, value }) => [type, value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

export const hasStarted = (block: ClubTime, now: ClubTime): boolean =>
  block.date < now.date || (block.date === now.date && block.hour <= now.hour);

export const hasEnded = (block: ClubTime, now: ClubTime): boolean =>
  block.date < now.date || (block.date === now.date && block.hour < now.hour);

export const addDays = (date: string, days: number): string => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};
