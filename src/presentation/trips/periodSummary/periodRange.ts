/** Matematica de fechas del resumen de periodo. Todo en fechas `YYYY-MM-DD` sin zona. */
export const MAX_RANGE_DAYS = 366;

export interface DateRange {
  from: string;
  to: string;
}

const pad = (value: number) => String(value).padStart(2, '0');
const toISO = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseISO = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
};

/** Mes anterior al de `today` (month 1-12). */
export const defaultMonth = (today: Date = new Date()): { month: number; year: number } =>
  today.getMonth() === 0
    ? { month: 12, year: today.getFullYear() - 1 }
    : { month: today.getMonth(), year: today.getFullYear() };

export const monthRange = (month: number, year: number): DateRange => ({
  from: toISO(new Date(year, month - 1, 1)),
  to: toISO(new Date(year, month, 0)),
});

/** Lunes a domingo de la semana que contiene `isoDate`. */
export const weekRange = (isoDate: string): DateRange => {
  const day = parseISO(isoDate);
  const offset = (day.getDay() + 6) % 7; // lunes = 0
  const monday = new Date(day.getFullYear(), day.getMonth(), day.getDate() - offset);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return { from: toISO(monday), to: toISO(sunday) };
};

/** `null` si el rango sirve; si no, el mensaje para el usuario. */
export const validateRange = (from: string, to: string): string | null => {
  if (!from || !to) return 'Elegí las fechas desde y hasta.';
  if (to < from) return 'La fecha hasta no puede ser anterior a la fecha desde.';
  const days = Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86_400_000) + 1;
  if (days > MAX_RANGE_DAYS) return `El período no puede superar los ${MAX_RANGE_DAYS} días.`;
  return null;
};
