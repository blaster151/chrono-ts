import { DateTime } from './datetime';
import { TimeUnit } from './types';

const SQL_FORMATS = [
  {
    type: 'standard' as const,
    pattern: /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(?:\s*([+-]\d{2}:?\d{2})|Z)?$/,
    converter: (match: RegExpMatchArray) => {
      const ms = match[7] ? parseInt(match[7].slice(0, 3).padEnd(3, '0')) : 0;
      const date = new Date(Date.UTC(
        parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
        parseInt(match[4]), parseInt(match[5]), parseInt(match[6]), ms
      ));
      
      if (match[8]) {
        const offset = match[8].replace(':', '');
        const hours = parseInt(offset.slice(0, 2));
        const minutes = parseInt(offset.slice(2));
        const totalOffset = (hours * 60 + minutes) * (offset.startsWith('+') ? 1 : -1);
        date.setUTCMinutes(date.getUTCMinutes() - totalOffset);
      }
      
      return date;
    }
  },
  {
    type: 'standard' as const,
    pattern: /^(\d{4})-(\d{2})-(\d{2})$/,
    converter: (match: RegExpMatchArray) => new Date(
      parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3])
    )
  },
  {
    type: 'standard' as const,
    pattern: /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(?:\s*([+-]\d{2}:?\d{2})|Z)?$/,
    converter: (match: RegExpMatchArray) => {
      const ms = match[7] ? parseInt(match[7].slice(0, 3).padEnd(3, '0')) : 0;
      const date = new Date(Date.UTC(
        parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
        parseInt(match[4]), parseInt(match[5]), parseInt(match[6]), ms
      ));
      
      if (match[8]) {
        const offset = match[8].replace(':', '');
        const hours = parseInt(offset.slice(0, 2));
        const minutes = parseInt(offset.slice(2));
        const totalOffset = (hours * 60 + minutes) * (offset.startsWith('+') ? 1 : -1);
        date.setUTCMinutes(date.getUTCMinutes() - totalOffset);
      }
      
      return date;
    }
  },
  {
    type: 'standard' as const,
    pattern: /^(\d{4})\/(\d{2})\/(\d{2})$/,
    converter: (match: RegExpMatchArray) => new Date(
      parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3])
    )
  },
  {
    type: 'oracle' as const,
    pattern: /^(\d{2})-([A-Z]{3})-(\d{2}) (\d{2})\.(\d{2})\.(\d{2}) (AM|PM)$/,
    converter: (match: RegExpMatchArray) => {
      const months = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
      const year = parseInt(match[3]) + (parseInt(match[3]) < 50 ? 2000 : 1900);
      let hour = parseInt(match[4]);
      if (match[7] === 'PM' && hour !== 12) hour += 12;
      if (match[7] === 'AM' && hour === 12) hour = 0;
      return new Date(year, months[match[2] as keyof typeof months], parseInt(match[1]), hour, parseInt(match[5]), parseInt(match[6]));
    }
  },
  {
    type: 'oracle' as const,
    pattern: /^(\d{2})-([A-Z]{3})-(\d{4})$/,
    converter: (match: RegExpMatchArray) => {
      const months = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
      return new Date(parseInt(match[3]), months[match[2] as keyof typeof months], parseInt(match[1]));
    }
  },
  {
    type: 'compact' as const,
    pattern: /^(\d{4})(\d{2})(\d{2})(?:\s+|)(\d{2})(\d{2})(\d{2})$/,
    converter: (match: RegExpMatchArray) => new Date(
      parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
      parseInt(match[4]), parseInt(match[5]), parseInt(match[6])
    )
  },
  {
    type: 'iso' as const,
    pattern: /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?Z$/,
    converter: (match: RegExpMatchArray) => {
      const ms = match[7] ? parseInt(match[7].slice(0, 3).padEnd(3, '0')) : 0;
      return new Date(Date.UTC(
        parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
        parseInt(match[4]), parseInt(match[5]), parseInt(match[6]), ms
      ));
    }
  }
];

export let lastSuccessfulSQLFormat: typeof SQL_FORMATS[0] | null = null;

export function parseFromSQL(input: string): DateTime | null {
  console.log('[parseFromSQL] Input:', input);
  
  // Try cached format first if available
  if (lastSuccessfulSQLFormat) {
    console.log('[parseFromSQL] Trying cached format:', lastSuccessfulSQLFormat);
    const result = parseWithFormat(input, lastSuccessfulSQLFormat);
    if (result) {
      console.log('[parseFromSQL] Successfully parsed with cached format');
      return result;
    }
  }
  
  // Try each SQL format in order
  for (const format of SQL_FORMATS) {
    console.log('[parseFromSQL] Trying format:', format);
    const result = parseWithFormat(input, format);
    if (result) {
      console.log('[parseFromSQL] Successfully parsed with format:', format);
      lastSuccessfulSQLFormat = format;
      return result;
    }
  }
  
  console.log('[parseFromSQL] Failed to parse with any format');
  return null;
}

function parseWithFormat(input: string, format: typeof SQL_FORMATS[0]): DateTime | null {
  console.log('[parseWithFormat] Input:', input, 'Format:', format);
  
  const match = input.match(format.pattern);
  if (match) {
    const date = format.converter(match);
    if (!isNaN(date.getTime())) {
      const result = DateTime.from(date);
      return result || null;
    }
  }
  
  return null;
}

export function parseFlexible(input: string, strict: boolean = false): DateTime | null {
  if (!input) return null;
  input = input.trim().toLowerCase();

  // Predefined Formats (Strict Mode)
  if (strict) {
    const knownFormats = [
      /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
      /^\d{2}\/\d{2}\/\d{4}$/, // MM/DD/YYYY or DD/MM/YYYY
      /^\d{4}\/\d{2}\/\d{2}$/ // YYYY/MM/DD
    ];
    if (!knownFormats.some((regex) => regex.test(input))) return null;
  }

  // Handle YYYY-MM-DD as UTC (fix leap year parsing)
  const ymdMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    const date = new Date(Date.UTC(year, month, day));
    if (!isNaN(date.getTime())) {
      const result = DateTime.from(date);
      return result || null;
    }
    return null;
  }

  // Handle date formats with slashes (MM/DD/YYYY or DD/MM/YYYY)
  const slashDateMatch = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashDateMatch) {
    const first = parseInt(slashDateMatch[1]);
    const second = parseInt(slashDateMatch[2]);
    const year = parseInt(slashDateMatch[3]);
    
    let month: number, day: number;
    
    // Determine if it's MM/DD/YYYY or DD/MM/YYYY
    if (first >= 1 && first <= 12 && second >= 1 && second <= 31) {
      // Could be either format, but MM/DD/YYYY is more common in US context
      // Let's try MM/DD/YYYY first
      month = first - 1; // JS months are 0-based
      day = second;
    } else if (second >= 1 && second <= 12 && first >= 1 && first <= 31) {
      // This is definitely DD/MM/YYYY
      month = second - 1; // JS months are 0-based
      day = first;
    } else {
      // Invalid date
      return null;
    }
    
    // Validate the date
    const date = new Date(year, month, day);
    if (!isNaN(date.getTime())) {
      const result = DateTime.from(date);
      return result || null;
    }
    return null;
  }

  // Handle weekday references
  const weekdayMatch = input.match(/^(next|last)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/);
  if (weekdayMatch) {
    const [, direction, weekday] = weekdayMatch;
    const now = DateTime.now();
    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const targetDay = weekdays.indexOf(weekday);
    const currentDay = now.getDay();
    
    let daysToAdd = targetDay - currentDay;
    if (direction === 'next') {
      if (daysToAdd <= 0) daysToAdd += 7;
    } else { // last
      if (daysToAdd >= 0) daysToAdd -= 7;
    }
    
    const result = now.add(daysToAdd, TimeUnit.Days);
    return result;
  }

  // Handle basic relative dates
  const now = DateTime.now();
  switch (input) {
    case 'yesterday': {
      const result = now.subtract(1, TimeUnit.Days);
      return result;
    }
    case 'tomorrow': {
      const result = now.add(1, TimeUnit.Days);
      return result;
    }
    case 'next week': {
      const result = now.add(7, TimeUnit.Days);
      return result;
    }
    case 'last week': {
      const result = now.subtract(7, TimeUnit.Days);
      return result;
    }
    default: break;
  }

  // Handle fuzzy time phrases
  const fuzzyMatch = input.match(/^(about|roughly|approximately)\s+(\d+)\s+(day|days|week|weeks|month|months|year|years)\s+ago$/);
  if (fuzzyMatch) {
    const [, , amount, unit] = fuzzyMatch;
    const numAmount = parseInt(amount, 10);
    let timeUnit: TimeUnit;
    
    switch (unit) {
      case 'day':
      case 'days':
        timeUnit = TimeUnit.Days;
        break;
      case 'week':
      case 'weeks':
        timeUnit = TimeUnit.Weeks;
        break;
      case 'month':
      case 'months':
        timeUnit = TimeUnit.Months;
        break;
      case 'year':
      case 'years':
        timeUnit = TimeUnit.Years;
        break;
      default:
        return null;
    }
    
    const result = now.subtract(numAmount, timeUnit);
    return result;
  }

  // Standard Date Parsing
  const parsed = new Date(input);
  if (isNaN(parsed.getTime())) return null;
  
  const result = DateTime.from(parsed);
  return result || null;
}

export function parseISO(isoString: string): DateTime | null {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return null;
    const result = DateTime.from(date);
    return result || null;
  } catch {
    return null;
  }
}

export function parseRFC2822(rfc2822String: string): DateTime | null {
  try {
    const date = new Date(rfc2822String);
    if (isNaN(date.getTime())) return null;
    const result = DateTime.from(date);
    return result || null;
  } catch {
    return null;
  }
}

function createLocalDate(
  year: number,
  month: number,
  day: number,
  hour: number = 0,
  minute: number = 0,
  second: number = 0,
  millisecond: number = 0,
  isUTC: boolean = false
): Date {
  const date = new Date();
  if (isUTC) {
    date.setUTCFullYear(year);
    date.setUTCMonth(month);
    date.setUTCDate(day);
    date.setUTCHours(hour, minute, second, millisecond);
  } else {
    date.setFullYear(year);
    date.setMonth(month);
    date.setDate(day);
    date.setHours(hour, minute, second, millisecond);
  }
  return date;
} 