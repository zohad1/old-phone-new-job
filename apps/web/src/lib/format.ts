const number = (digits: number) =>
  new Intl.NumberFormat('en', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const whole = (value: number) => number(0).format(value);
export const units = (value: number) => number(value < 10 ? 1 : 0).format(value);
/** Steps of ten. The phone does not know the last digit. */
export const watts = (value: number) => whole(Math.round(value / 10) * 10);

export function duration(seconds: number): string {
  if (seconds < 90) return `${Math.max(1, Math.round(seconds))} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 && hours < 10 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
}

export const clock = (at: number) =>
  new Date(at).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
export const date = (at: number) =>
  new Date(at).toLocaleDateString('en', { day: 'numeric', month: 'long' });
export const shortDate = (at: number) =>
  new Date(at).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

/** For fields of the type "date", in local time. */
export function dateField(at: number): string {
  const day = new Date(at);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}
export const fromDateField = (text: string) => new Date(`${text}T00:00`).getTime();
