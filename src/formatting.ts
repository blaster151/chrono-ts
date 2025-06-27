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

export function formatDate(date: Date | null, pattern: string, isUTC: boolean = false): string {
  if (!date || !pattern) {
    return '';
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // For UTC dates, use UTC getters
  // For non-UTC dates, use local getters
  const getters = {
    YYYY: isUTC ? date.getUTCFullYear() : date.getFullYear(),
    MM: (isUTC ? date.getUTCMonth() : date.getMonth()) + 1,
    DD: isUTC ? date.getUTCDate() : date.getDate(),
    HH: isUTC ? date.getUTCHours() : date.getHours(),
    mm: isUTC ? date.getUTCMinutes() : date.getMinutes(),
    ss: isUTC ? date.getUTCSeconds() : date.getSeconds(),
    SSS: isUTC ? date.getUTCMilliseconds() : date.getMilliseconds(),
    dddd: dayNames[isUTC ? date.getUTCDay() : date.getDay()],
  };

  console.log('[formatDate] Input date:', date.toISOString());
  console.log('[formatDate] Pattern:', pattern);
  console.log('[formatDate] Is UTC:', isUTC);
  console.log('[formatDate] Local hours:', date.getHours());
  console.log('[formatDate] UTC hours:', date.getUTCHours());

  return pattern.replace(/YYYY|MM|DD|HH|mm|ss|SSS|dddd/g, (match) => {
    const value = getters[match as keyof typeof getters];
    return match === 'SSS' ? String(value).padStart(3, '0') : String(value).padStart(2, '0');
  });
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
  const offsetMinutes = -date.getTimezoneOffset();
  if (!formatted) return offsetMinutes;
  const absOffset = Math.abs(offsetMinutes);
  const hours = Math.floor(absOffset / 60);
  const minutes = absOffset % 60;
  return `${offsetMinutes > 0 ? "+" : "-"}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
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