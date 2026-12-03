export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export const WEEKDAY_SHORT_MON_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

export const WEEKDAY_NAMES_MON_ES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function addDaysIso(iso: string, delta: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + delta);
  return toIsoDate(d);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

/** 0 = Monday, 6 = Sunday */
export function getWeekdayMondayStart(iso: string): number {
  const jsDay = parseIsoDate(iso).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return (jsDay + 6) % 7;
}

export function isWeekendIso(iso: string): boolean {
  const wd = getWeekdayMondayStart(iso);
  return wd === 5 || wd === 6;
}

export function formatWeekdayEs(iso: string): string {
  return WEEKDAY_NAMES_MON_ES[getWeekdayMondayStart(iso)];
}

export function formatDateFullEs(iso: string): string {
  const d = parseIsoDate(iso);
  const weekday = WEEKDAY_NAMES_MON_ES[getWeekdayMondayStart(iso)].toLowerCase();
  const day = d.getDate();
  const month = MONTH_NAMES_ES[d.getMonth()].toLowerCase();
  const year = d.getFullYear();
  return `${weekday}, ${day} de ${month} de ${year}`;
}

export function formatDateShortEs(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_SHORT_ES[m - 1].toLowerCase()}`;
}

export function formatDateRangeEs(startIso: string, endIso: string): string {
  if (startIso === endIso) return formatDateShortEs(startIso);
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (sy === ey && sm === em) {
    return `${sd}–${ed} ${MONTH_SHORT_ES[sm - 1].toLowerCase()}`;
  }
  if (sy === ey) {
    return `${sd} ${MONTH_SHORT_ES[sm - 1].toLowerCase()} – ${ed} ${MONTH_SHORT_ES[em - 1].toLowerCase()}`;
  }
  return `${sd} ${MONTH_SHORT_ES[sm - 1].toLowerCase()} ${sy} – ${ed} ${MONTH_SHORT_ES[em - 1].toLowerCase()} ${ey}`;
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}

/** Returns 35 or 42 cells starting on Monday for a given month (0-11). */
export function getMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayIso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
  const leadingEmpty = getWeekdayMondayStart(firstDayIso);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((leadingEmpty + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const offset = i - leadingEmpty;
    const cellIso = addDaysIso(firstDayIso, offset);
    const cellDay = Number(cellIso.split('-')[2]);
    cells.push({
      iso: cellIso,
      day: cellDay,
      inCurrentMonth: offset >= 0 && offset < daysInMonth,
    });
  }
  return cells;
}
