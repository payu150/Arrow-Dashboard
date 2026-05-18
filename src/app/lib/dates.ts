export function todayISO() {
  return toISODate(new Date());
}

export function yesterdayISO() {
  return addDaysISO(todayISO(), -1);
}

export function toISODate(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function addDaysISO(date: string, days: number) {
  const next = new Date(`${date}T00:00:00`);
  next.setDate(next.getDate() + days);
  return toISODate(next);
}

export function monthEndISO(date: string) {
  const value = new Date(`${date}T00:00:00`);
  return toISODate(new Date(value.getFullYear(), value.getMonth() + 1, 0));
}

export function isDateInRange(date: string, startDate: string, endDate: string) {
  return date >= startDate && date <= endDate;
}
