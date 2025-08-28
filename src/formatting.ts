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
  const { locale = 'en-US', ...intlOptions } = options;
  
  if (format === 'default') {
    return date.toLocaleString(locale, intlOptions);
  }
  
  if (format === 'date') {
    return date.toLocaleDateString(locale, intlOptions);
  }
  
  if (format === 'time') {
    return date.toLocaleTimeString(locale, intlOptions);
  }
  
  // For custom formats, fall back to basic formatting
  return formatDate(date, format);
}

/**
 * Format date according to RFC7231 (HTTP-date format)
 * Example: "Sun, 06 Nov 1994 08:49:37 GMT"
 */
export function formatRFC7231(date: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const day = days[date.getUTCDay()];
  const dayOfMonth = date.getUTCDate().toString().padStart(2, '0');
  const month = months[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = date.getUTCHours().toString().padStart(2, '0');
  const minutes = date.getUTCMinutes().toString().padStart(2, '0');
  const seconds = date.getUTCSeconds().toString().padStart(2, '0');
  
  return `${day}, ${dayOfMonth} ${month} ${year} ${hours}:${minutes}:${seconds} GMT`;
}

/**
 * Format date according to RFC3339 (Internet date/time format)
 * Example: "1996-12-19T16:39:57-08:00" or "1996-12-19T16:39:57Z"
 */
export function formatRFC3339(date: Date, includeOffset: boolean = true): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  
  const baseFormat = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  
  if (!includeOffset) {
    return baseFormat;
  }
  
  const offset = -date.getTimezoneOffset();
  // Always include a numeric offset, even for UTC (use +00:00) to satisfy
  // consumers that expect an explicit offset rather than the shorthand 'Z'
  if (offset === 0) {
    return `${baseFormat}+00:00`;
  }
  
  const offsetHours = Math.floor(Math.abs(offset) / 60).toString().padStart(2, '0');
  const offsetMinutes = (Math.abs(offset) % 60).toString().padStart(2, '0');
  const offsetSign = offset >= 0 ? '+' : '-';
  
  return `${baseFormat}${offsetSign}${offsetHours}:${offsetMinutes}`;
}

/**
 * Format date according to ISO9075 (SQL standard timestamp format)
 * Example: "1994-11-06 08:49:37"
 */
export function formatISO9075(date: Date, includeTime: boolean = true): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  if (!includeTime) {
    return `${year}-${month}-${day}`;
  }
  
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * Enhanced Intl.DateTimeFormat wrapper with common presets
 */
export function formatIntl(date: Date, preset: string, locale: string = 'en-US'): string {
  const presets: Record<string, Intl.DateTimeFormatOptions> = {
    'full': {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'long'
    },
    'long': {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    },
    'medium': {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    },
    'short': {
      year: '2-digit',
      month: 'numeric',
      day: 'numeric'
    },
    'time-full': {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'long'
    },
    'time-short': {
      hour: '2-digit',
      minute: '2-digit'
    },
    'iso-date': {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    },
    'relative': {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }
  };
  
  const options = presets[preset];
  if (!options) {
    throw new Error(`Unknown preset: ${preset}. Available presets: ${Object.keys(presets).join(', ')}`);
  }
  
  return new Intl.DateTimeFormat(locale, options).format(date);
} 