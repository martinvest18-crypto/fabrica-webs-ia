/** Fechas AAAA-MM-DD en UTC. */
export const DAY_MS = 86_400_000;

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (day: string, n: number) =>
  isoDay(new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS));

/** Los `n` días que terminan en `end`, en orden. */
export const lastDays = (end: string, n: number) =>
  Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
