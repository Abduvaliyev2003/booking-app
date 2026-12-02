export const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function dateOnlyParts(value: string): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error('Invalid API date');
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function dateTimeParts(value: string): [number, number, number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) throw new Error('Invalid API date-time');
  return [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5])];
}

export function weekdayIndex(value: string): number {
  const [year, month, day] = dateOnlyParts(value);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function nextDateKeys(timeZone: string, count: number): string[] {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
  }).formatToParts(new Date());
  const get = (type: string): number => Number(parts.find((part) => part.type === type)?.value);
  const first = new Date(Date.UTC(get('year'), get('month') - 1, get('day')));
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(first.getTime() + index * 86_400_000);
    return `${day.getUTCFullYear()}-${String(day.getUTCMonth() + 1).padStart(2, '0')}-${String(day.getUTCDate()).padStart(2, '0')}`;
  });
}

export function formatCalendarDate(value: string, language: string, options: Intl.DateTimeFormatOptions = {}): string {
  const [year, month, day] = dateOnlyParts(value);
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'UTC', ...options })
    .format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatFullDateTime(value: string, language: string): string {
  const [year, month, day, hour, minute] = dateTimeParts(value);
  const wallClockAsUtc = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(wallClockAsUtc);
  return `${date}, ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatTime(value: string): string {
  const [, , , hour, minute] = dateTimeParts(value);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function addMinutesPreservingOffset(value: string, minutes: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})([+-])(\d{2}):(\d{2})$/.exec(value);
  if (!match) return new Date(new Date(value).getTime() + minutes * 60_000).toISOString();
  const [, y, mo, d, h, mi, sec, sign, offsetHours, offsetMinutes] = match;
  const offset = (Number(offsetHours) * 60 + Number(offsetMinutes)) * (sign === '+' ? 1 : -1);
  const instant = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(sec)) - offset * 60_000 + minutes * 60_000;
  const local = new Date(instant + offset * 60_000);
  const pad = (part: number): string => String(part).padStart(2, '0');
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}${sign}${offsetHours}:${offsetMinutes}`;
}
