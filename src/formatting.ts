import { DateTime } from './datetime';
import { TimeUnit, RelativeUnit, RelativeCutoff } from './types';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

type DateComponent = 'FullYear' | 'Month' | 'Date' | 'Day' | 'Hours' | 'Minutes' | 'Seconds' | 'Milliseconds';

export function formatDate(date: Date, pattern: string, isUTC: boolean = false): string {
  console.log('[formatDate] Input date:', date.toISOString());
  console.log('[formatDate] Pattern:', pattern);
  console.log('[formatDate] Is UTC:', isUTC);
  console.log('[formatDate] Local hours:', date.getHours());
  console.log('[formatDate] UTC hours:', date.getUTCHours());

  if (!date || !pattern) return '';

  // For non-UTC dates, we need to handle the timezone offset
  if (!isUTC) {
    // Create a new date adjusted for the timezone
    const offset = date.getTimezoneOffset();
    date = new Date(date.getTime() + offset * 60000);
  }

  // For UTC dates, we don't need to adjust the time since we're using UTC getters
  const getters: Record<DateComponent, number> = {
    FullYear: isUTC ? date.getUTCFullYear() : date.getFullYear(),
    Month: isUTC ? date.getUTCMonth() : date.getMonth(),
    Date: isUTC ? date.getUTCDate() : date.getDate(),
    Day: isUTC ? date.getUTCDay() : date.getDay(),
    Hours: isUTC ? date.getUTCHours() : date.getHours(),
    Minutes: isUTC ? date.getUTCMinutes() : date.getMinutes(),
    Seconds: isUTC ? date.getUTCSeconds() : date.getSeconds(),
    Milliseconds: isUTC ? date.getUTCMilliseconds() : date.getMilliseconds()
  };

  const getComponent = (method: DateComponent): number => getters[method];

  const tokens: { [key: string]: () => string } = {
    // Year tokens
    YYYY: () => getComponent('FullYear').toString().padStart(4, '0'),
    YY: () => getComponent('FullYear').toString().slice(-2),
    Y: () => getComponent('FullYear').toString(),
    
    // Month tokens
    MMMM: () => MONTH_NAMES[getComponent('Month')],
    MMM: () => MONTH_NAMES[getComponent('Month')].slice(0, 3),
    MM: () => (getComponent('Month') + 1).toString().padStart(2, '0'),
    M: () => (getComponent('Month') + 1).toString(),
    
    // Day tokens
    DDDD: () => WEEKDAY_NAMES[getComponent('Day')],
    DDD: () => WEEKDAY_NAMES[getComponent('Day')].slice(0, 3),
    DD: () => getComponent('Date').toString().padStart(2, '0'),
    D: () => getComponent('Date').toString(),
    Do: () => getComponent('Date') + getOrdinalSuffix(getComponent('Date')),
    
    // Hour tokens
    HH: () => getComponent('Hours').toString().padStart(2, '0'),
    H: () => getComponent('Hours').toString(),
    hh: () => (getComponent('Hours') % 12 || 12).toString().padStart(2, '0'),
    h: () => (getComponent('Hours') % 12 || 12).toString(),
    A: () => getComponent('Hours') < 12 ? 'AM' : 'PM',
    a: () => getComponent('Hours') < 12 ? 'am' : 'pm',
    
    // Minute tokens
    mm: () => getComponent('Minutes').toString().padStart(2, '0'),
    m: () => getComponent('Minutes').toString(),
    
    // Second tokens
    ss: () => getComponent('Seconds').toString().padStart(2, '0'),
    s: () => getComponent('Seconds').toString(),
    
    // Millisecond tokens
    SSS: () => getComponent('Milliseconds').toString().padStart(3, '0'),
    S: () => getComponent('Milliseconds').toString(),
    
    // Timezone tokens
    Z: () => getTimeZoneOffset(date).toString(),
    z: () => Intl.DateTimeFormat().resolvedOptions().timeZone
  };

  let result = pattern;

  // Replace tokens with actual values
  for (const [token, getter] of Object.entries(tokens)) {
    result = result.replace(new RegExp(token, 'g'), getter());
  }

  console.log('[formatDate] Result:', result);
  return result;
}

export function getOrdinalSuffix(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export function getTimeZoneOffset(date: Date, formatted = false): string | number {
  const offsetMinutes = date.getTimezoneOffset();
  if (!formatted) return offsetMinutes;
  const absOffset = Math.abs(offsetMinutes);
  const hours = Math.floor(absOffset / 60);
  const minutes = absOffset % 60;
  return `${offsetMinutes < 0 ? "+" : "-"}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatToLocaleString(date: Date, format: string = 'default', options: Intl.DateTimeFormatOptions & { locale?: string } = {}): string {
  const locale = options.locale || 'en-US';
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: true,
    timeZoneName: 'short'
  };

  switch (format) {
    case 'DATE_FULL':
      return date.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    case 'DATE_LONG':
      return date.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    case 'DATE_MEDIUM':
      return date.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    case 'DATE_SHORT':
      return date.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      });
    case 'TIME_FULL':
      return date.toLocaleTimeString(locale, {
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true,
        timeZoneName: 'short'
      });
    case 'TIME_LONG':
      return date.toLocaleTimeString(locale, {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
        timeZoneName: 'short'
      });
    case 'TIME_MEDIUM':
      return date.toLocaleTimeString(locale, {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true
      });
    case 'TIME_SHORT':
      return date.toLocaleTimeString(locale, {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true
      });
    case 'default':
      return date.toLocaleString(locale, { ...defaultOptions, ...options });
    default:
      throw new Error(`Invalid format: ${format}`);
  }
} 