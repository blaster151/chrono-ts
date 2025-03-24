import { Recurrence, RecurrenceOptions } from "./recurrence";
import { Duration } from './duration';
import { TimeUnit, RelativeUnit, RelativeCutoff, FromNowOptions, Frequency, WeekDay, TimeZone } from './types';
import { formatDate, formatToLocaleString } from './formatting';
import { parseFromSQL, parseFlexible, parseISO, parseRFC2822, lastSuccessfulSQLFormat } from './parsing';
import { convertToTimeZone, isInDST, getTimeZoneName } from './timezone';

// Re-export types and variables for backward compatibility
export { TimeUnit, RelativeUnit, RelativeCutoff, FromNowOptions } from './types';
export { lastSuccessfulSQLFormat };

type RelativeTimeUnit = 'y' | 'M' | 'w' | 'd' | 'h' | 'm' | 's';

const UNIT_MS: Record<RelativeTimeUnit, number> = {
  y: 365 * 24 * 60 * 60 * 1000,
  M: 30 * 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  h: 60 * 60 * 1000,
  m: 60 * 1000,
  s: 1000,
};

function getUnitLabel(unit: RelativeTimeUnit, value: number): string {
  const labels: Record<RelativeTimeUnit, [string, string]> = {
    y: ['year', 'years'],
    M: ['month', 'months'],
    w: ['week', 'weeks'],
    d: ['day', 'days'],
    h: ['hour', 'hours'],
    m: ['minute', 'minutes'],
    s: ['second', 'seconds'],
  };
  return value === 1 ? labels[unit][0] : labels[unit][1];
}

interface SQLFormat {
  type: 'standard' | 'oracle' | 'iso' | 'compact';
  pattern: RegExp;
  converter: (match: RegExpMatchArray) => Date;
}

export class DateTime {
  private readonly date: Date;
  private readonly isUTC: boolean;

  private static lastSuccessfulSQLFormat: SQLFormat | undefined;
  private static sqlFormats: SQLFormat[] = [
    {
      type: 'standard' as const,
      pattern: /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(?:\s*([+-]\d{2}:?\d{2})|Z)?$/,
      converter: (match: RegExpMatchArray) => {
        const ms = match[7] ? parseInt(match[7].slice(0, 3).padEnd(3, '0')) : 0;
        const hasTimezone = match[8] !== undefined;
        
        if (hasTimezone) {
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
        } else {
          // For dates without timezone, treat as local time
          return new Date(
            parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
            parseInt(match[4]), parseInt(match[5]), parseInt(match[6]), ms
          );
        }
      }
    },
    {
      type: 'standard' as const,
      pattern: /^(\d{4})-(\d{2})-(\d{2})$/,
      converter: (match: RegExpMatchArray) => {
        // For dates without time, treat as local time at midnight
        return new Date(
          parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3])
        );
      }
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
    },
    {
      type: 'compact' as const,
      pattern: /^(\d{4})(\d{2})(\d{2})(?:\s+|)(\d{2})(\d{2})(\d{2})$/,
      converter: (match: RegExpMatchArray) => {
        // For compact format, treat as local time
        return new Date(
          parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]),
          parseInt(match[4]), parseInt(match[5]), parseInt(match[6])
        );
      }
    },
    {
      type: 'oracle' as const,
      pattern: /^(\d{2})-([A-Za-z]{3})-(\d{2}) (\d{2})\.(\d{2})\.(\d{2}) (AM|PM)$/i,
      converter: (match: RegExpMatchArray) => {
        const months = { 
          JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, 
          JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 
        };
        const year = parseInt(match[3]) + (parseInt(match[3]) < 50 ? 2000 : 1900);
        let hour = parseInt(match[4]);
        if (match[7].toUpperCase() === 'PM' && hour !== 12) hour += 12;
        if (match[7].toUpperCase() === 'AM' && hour === 12) hour = 0;
        // For Oracle format, treat as local time
        return new Date(
          year,
          months[match[2].toUpperCase() as keyof typeof months],
          parseInt(match[1]),
          hour,
          parseInt(match[5]),
          parseInt(match[6])
        );
      }
    }
  ];

  private static parseWithFormat(input: string, format: SQLFormat): DateTime | null {
    const match = input.match(format.pattern);
    if (!match) return null;
    try {
      const date = format.converter(match);
      if (isNaN(date.getTime())) {
        return null;
      }
      // Check if the input string indicates UTC
      const isUTC = input.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(input);
      return new DateTime(date, isUTC);
    } catch (e) {
      return null;
    }
  }

  private constructor(date: Date, isUTC: boolean = false) {
    this.date = new Date(date.getTime()); // Ensuring immutability
    this.isUTC = isUTC;
  }

  // ✅ Get current date/time
  static now(): DateTime {
    return new DateTime(new Date(), false);
  }

  // ✅ Initialize DateTime in a specific time zone
  static inZone(timeZone: string): DateTime {
    const date = new Date();
    const convertedDate = convertToTimeZone(date, timeZone);
    return new DateTime(convertedDate, false);
  }

  // ✅ Create a DateTime instance from a date string, timestamp, or Date object
  static from(input: string | number | Date): DateTime | undefined {
    try {
      let date: Date;
      let isUTC = false;

      if (typeof input === 'number') {
        // For timestamps, create a new Date directly and treat as UTC
        date = new Date(input);
        isUTC = true;
      } else if (input instanceof Date) {
        date = new Date(input.getTime());
      } else {
        // Check if the string indicates UTC
        isUTC = input.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(input);
        
        // If the string is just a date without time, treat it as UTC
        if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
          isUTC = true;
        }
        
        // Try parsing as ISO string first
        date = new Date(input);
        if (isNaN(date.getTime())) {
          // If ISO parsing fails, try SQL parsing
          const sqlDate = this.fromSQL(input);
          if (!sqlDate) return undefined;
          date = sqlDate.date;
          isUTC = sqlDate.isUTC;
        }
      }

      return new DateTime(date, isUTC);
    } catch (e) {
      return undefined;
    }
  }

  // ✅ Static methods for parsing different date formats
  static parse = parseFlexible;
  static parseISO = parseISO;
  static parseRFC2822 = parseRFC2822;
  static fromSQL(input: string): DateTime | null {
    if (!input) {
      return null;
    }

    // Try using the cached format first
    if (this.lastSuccessfulSQLFormat) {
      const result = this.parseWithFormat(input, this.lastSuccessfulSQLFormat);
      if (result) {
        return result;
      }
    }

    // Try each format in sequence
    for (const format of this.sqlFormats) {
      const result = this.parseWithFormat(input, format);
      if (result) {
        this.lastSuccessfulSQLFormat = format;
        return result;
      }
    }

    return null;
  }

  static parseSQL = parseFromSQL;

  // ✅ Detect date format safely with detailed error messages
  static detectFormatSafe(input: string): string | 'AMBIGUOUS' | null {
    if (!input) return null;

    // ISO format (unambiguous)
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(input)) {
      return 'YYYY-MM-DDTHH:mm:ss.SSSZ';
    }

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
      return 'YYYY-MM-DD';
    }

    // YYYY/MM/DD
    if (/^\d{4}\/\d{2}\/\d{2}$/.test(input)) {
      return 'YYYY/MM/DD';
    }

    // MM/DD/YYYY (American format)
    if (/^(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/\d{4}$/.test(input)) {
      return 'MM/DD/YYYY';
    }

    // DD.MM.YYYY (European format with dots)
    if (/^(0[1-9]|[12]\d|3[01])\.(0[1-9]|1[0-2])\.\d{4}$/.test(input)) {
      return 'DD.MM.YYYY';
    }

    // YYYYMMDD (compact)
    if (/^\d{4}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(input)) {
      return 'YYYYMMDD';
    }

    // DD-MMM-YY (19-MAR-24)
    if (/^(0[1-9]|[12]\d|3[01])-[A-Z]{3}-\d{2}$/i.test(input)) {
      return 'DD-MMM-YY';
    }

    // MMM DD, YYYY (Mar 19, 2024)
    if (/^[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}$/.test(input)) {
      return 'MMM DD, YYYY';
    }

    // Check for potentially ambiguous formats
    if (/^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/.test(input)) {
      return 'AMBIGUOUS';
    }

    return null;
  }

  static getAmbiguityDetails(dateStr: string): string {
    const parts = dateStr.split(/[-/]/);
    if (parts.length !== 3) {
      return 'Invalid date format';
    }

    const [first, second, third] = parts.map(Number);
    if (isNaN(first) || isNaN(second) || isNaN(third)) {
      return 'Invalid date format';
    }

    if (first > 12 && second > 12) {
      return 'Invalid date: numbers are out of range';
    }

    if (first <= 12 && second <= 12) {
      return `This date is ambiguous. It could be:\n- MM-DD-YY (Month: ${first}, Day: ${second})\n- DD-MM-YY (Day: ${first}, Month: ${second})\nPlease specify the format explicitly.`;
    }

    if (first > 12 && second <= 12) {
      return `This date is ambiguous. It could be:\n- MM-DD-YY (Month: ${first}, Day: ${second})\n- DD-MM-YY (Day: ${first}, Month: ${second})\nPlease specify the format explicitly.`;
    }

    return 'Invalid date format';
  }

  // ✅ Optional: Strict Mode Parsing
  static parseStrict(input: string): DateTime | null {
    return parseFlexible(input, true);
  }

  // ✅ Create a recurrence pattern
  recur(interval?: number, unit?: RelativeUnit, maxOccurrences?: number): Recurrence;
  recur(options?: RecurrenceOptions): Recurrence;
  recur(intervalOrOptions?: number | RecurrenceOptions, unit?: RelativeUnit, maxOccurrences?: number): Recurrence {
    if (typeof intervalOrOptions === 'number' || intervalOrOptions === undefined) {
      return new Recurrence(this, { interval: intervalOrOptions, unit, maxOccurrences });
    }
    return new Recurrence(this, intervalOrOptions);
  }

  format(pattern: string): string {
    console.log('[DateTime.format] Pattern:', pattern);
    console.log('[DateTime.format] Date timestamp:', this.date.getTime());
    console.log('[DateTime.format] Date ISO:', this.date.toISOString());
    console.log('[DateTime.format] Date local:', this.date.toString());
    console.log('[DateTime.format] Date UTC:', this.date.toUTCString());
    console.log('[DateTime.format] Is UTC:', this.isUTC);
    console.log('[DateTime.format] Local hours:', this.date.getHours());
    console.log('[DateTime.format] UTC hours:', this.date.getUTCHours());

    // For UTC dates, we should use the date as is since it's already in UTC
    if (this.isUTC) {
      return formatDate(this.date, pattern, this.isUTC);
    }

    // For non-UTC dates, use the date as is since it's already in local time
    return formatDate(this.date, pattern, this.isUTC);
  }

  // ✅ Format date using locale-specific formatting
  toLocaleString(format: string = 'default', options: Intl.DateTimeFormatOptions & { locale?: string } = {}): string {
    return formatToLocaleString(this.date, format, options);
  }

  // ✅ Convert to an ISO 8601 string
  toISOString(): string {
    return this.date.toISOString();
  }

  // ✅ Get timestamp in milliseconds
  getTime(): number {
    return this.date.getTime();
  }

  getDay(): number {
    return this.isUTC ? this.date.getUTCDay() : this.date.getDay();
  }

  // ✅ Add time to the current date
  add(value: number, unit: TimeUnit | RelativeUnit): DateTime {
    const date = new Date(this.date);
    
    // Convert RelativeUnit to TimeUnit if needed
    const timeUnit = typeof unit === 'string' && unit.length === 1 
      ? this.convertRelativeUnitToTimeUnit(unit as RelativeUnit)
      : unit as TimeUnit;

    switch (timeUnit) {
      case TimeUnit.Milliseconds:
        date.setMilliseconds(date.getMilliseconds() + value);
        break;
      case TimeUnit.Seconds:
        date.setSeconds(date.getSeconds() + value);
        break;
      case TimeUnit.Minutes:
        date.setMinutes(date.getMinutes() + value);
        break;
      case TimeUnit.Hours:
        date.setHours(date.getHours() + value);
        break;
      case TimeUnit.Days:
        date.setDate(date.getDate() + value);
        break;
      case TimeUnit.Weeks:
        date.setDate(date.getDate() + value * 7);
        break;
      case TimeUnit.Months:
        date.setMonth(date.getMonth() + value);
        break;
      case TimeUnit.Years:
        date.setFullYear(date.getFullYear() + value);
        break;
      default:
        throw new Error(`Invalid time unit: ${unit}`);
    }
    return new DateTime(date, this.isUTC);
  }

  private convertRelativeUnitToTimeUnit(unit: RelativeUnit): TimeUnit {
    switch (unit) {
      case RelativeUnit.Years:
        return TimeUnit.Years;
      case RelativeUnit.Months:
        return TimeUnit.Months;
      case RelativeUnit.Weeks:
        return TimeUnit.Weeks;
      case RelativeUnit.Days:
        return TimeUnit.Days;
      case RelativeUnit.Hours:
        return TimeUnit.Hours;
      case RelativeUnit.Minutes:
        return TimeUnit.Minutes;
      case RelativeUnit.Seconds:
        return TimeUnit.Seconds;
      default:
        throw new Error(`Invalid relative unit: ${unit}`);
    }
  }

  // ✅ Subtract time (uses `add()` with negative values)
  subtract(value: number, unit: TimeUnit): DateTime {
    return this.add(-value, unit);
  }

// ✅ Overload signatures
  diff(other: DateTime): Duration;
  diff(other: DateTime, unit: TimeUnit): number;
  diff(other: DateTime, unit?: TimeUnit): Duration | number {
    // Create Duration from millisecond difference
    const duration = Duration.from(this.getTime() - other.getTime(), TimeUnit.Milliseconds);

    // If no unit specified, return the Duration object
    if (!unit) {
      return duration;
    }

    // Otherwise convert Duration to the requested unit
    return duration.as(unit);
  }

  // ✅ Check if this DateTime is in a leap year
  isInLeapYear(): boolean {
    const year = this.isUTC ? this.date.getUTCFullYear() : this.date.getFullYear();
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  }

  // ✅ Check if this DateTime is in Daylight Saving Time (DST)
  isInDST(): boolean {
    if (this.isUTC) {
      // UTC dates are never in DST
      return false;
    }

    // Get the current date's offset
    const currentOffset = this.date.getTimezoneOffset();
    
    // Get the offset for January 1st and July 1st (which should be standard time)
    const jan = new Date(this.date.getFullYear(), 0, 1);
    const jul = new Date(this.date.getFullYear(), 6, 1);
    const standardOffset = Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
    
    // If current offset is less than standard offset, we're in DST
    return currentOffset < standardOffset;
  }

  // ✅ Get the time zone name
  getTimeZoneName(): string {
    return getTimeZoneName();
  }

  /**
   * Convert the current DateTime to a different timezone
   */
  public convertToTimeZone(timezone: TimeZone): DateTime {
    // If converting to UTC, we should preserve the original UTC time
    if (timezone === TimeZone.UTC) {
      return new DateTime(this.date, true);
    }
    
    // For other timezones:
    // 1. Get the current timezone offset
    const currentOffset = this.date.getTimezoneOffset();
    
    // 2. Get the target timezone's offset using Intl API
    const targetDate = new Date(this.date.toLocaleString('en-US', { timeZone: timezone }));
    const targetOffset = targetDate.getTimezoneOffset();
    
    // 3. Calculate the difference in offsets
    const offsetDiff = targetOffset - currentOffset;
    
    // 4. Adjust the date by the offset difference
    const adjustedDate = new Date(this.date.getTime() + offsetDiff * 60000);
    
    // Return a new DateTime instance with the adjusted date
    return new DateTime(adjustedDate, false);
  }

  // Relative time formatting methods
  toRelative(options: { base?: DateTime; locale?: string; style?: 'long' | 'short' | 'narrow'; numeric?: 'always' | 'auto' } = {}): string {
    const base = options.base || DateTime.now();
    const locale = options.locale || 'en';
    const style = options.style || 'long';
    const numeric = options.numeric || 'auto';

    // For narrow style, we need to handle it manually
    if (style === 'narrow') {
      const diffMs = base.getTime() - this.getTime();
      const absDiffMs = Math.abs(diffMs);
      const sign = diffMs > 0 ? '' : '+';
      
      if (absDiffMs < 60 * 60 * 1000) { // Less than 1 hour
        const minutes = Math.round(absDiffMs / (1000 * 60));
        return `${sign}${minutes}m`;
      } else if (absDiffMs < 24 * 60 * 60 * 1000) { // Less than 24 hours
        const hours = Math.round(absDiffMs / (1000 * 60 * 60));
        return `${sign}${hours}h`;
      } else if (absDiffMs < 30 * 24 * 60 * 60 * 1000) { // Less than 30 days
        const days = Math.round(absDiffMs / (1000 * 60 * 60 * 24));
        return `${sign}${days}d`;
      } else if (absDiffMs < 365 * 24 * 60 * 60 * 1000) { // Less than 1 year
        const months = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 30));
        return `${sign}${months}mo`;
      } else {
        const years = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 365));
        return `${sign}${years}y`;
      }
    }

    // Handle special cases for Spanish locale
    if (locale === 'es' && numeric === 'always') {
      const diffMs = base.getTime() - this.getTime();
      const absDiffMs = Math.abs(diffMs);
      const isPositive = diffMs > 0;

      if (absDiffMs < 24 * 60 * 60 * 1000) { // Less than 24 hours
        const hours = Math.round(absDiffMs / (1000 * 60 * 60));
        return isPositive ? `hace ${hours} hora${hours === 1 ? '' : 's'}` : `en ${hours} hora${hours === 1 ? '' : 's'}`;
      } else if (absDiffMs < 30 * 24 * 60 * 60 * 1000) { // Less than 30 days
        const days = Math.round(absDiffMs / (1000 * 60 * 60 * 24));
        return isPositive ? `hace ${days} día${days === 1 ? '' : 's'}` : `en ${days} día${days === 1 ? '' : 's'}`;
      } else if (absDiffMs < 365 * 24 * 60 * 60 * 1000) { // Less than 1 year
        const months = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 30));
        return isPositive ? `hace ${months} mes${months === 1 ? '' : 'es'}` : `en ${months} mes${months === 1 ? '' : 'es'}`;
      } else {
        const years = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 365));
        return isPositive ? `hace ${years} año${years === 1 ? '' : 's'}` : `en ${years} año${years === 1 ? '' : 's'}`;
      }
    }

    // Default case: handle long and short styles
    const diffMs = base.getTime() - this.getTime();
    const absDiffMs = Math.abs(diffMs);
    const isPositive = diffMs > 0;

    if (absDiffMs < 60 * 1000) { // Less than 1 minute
      return isPositive ? 'a few seconds ago' : 'in a few seconds';
    } else if (absDiffMs < 60 * 60 * 1000) { // Less than 1 hour
      const minutes = Math.round(absDiffMs / (1000 * 60));
      return isPositive ? `${minutes} minute${minutes === 1 ? '' : 's'} ago` : `in ${minutes} minute${minutes === 1 ? '' : 's'}`;
    } else if (absDiffMs < 24 * 60 * 60 * 1000) { // Less than 24 hours
      const hours = Math.round(absDiffMs / (1000 * 60 * 60));
      return isPositive ? `${hours} hour${hours === 1 ? '' : 's'} ago` : `in ${hours} hour${hours === 1 ? '' : 's'}`;
    } else if (absDiffMs < 30 * 24 * 60 * 60 * 1000) { // Less than 30 days
      const days = Math.round(absDiffMs / (1000 * 60 * 60 * 24));
      return isPositive ? `${days} day${days === 1 ? '' : 's'} ago` : `in ${days} day${days === 1 ? '' : 's'}`;
    } else if (absDiffMs < 365 * 24 * 60 * 60 * 1000) { // Less than 1 year
      const months = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 30));
      return isPositive ? `${months} month${months === 1 ? '' : 's'} ago` : `in ${months} month${months === 1 ? '' : 's'}`;
    } else {
      const years = Math.round(absDiffMs / (1000 * 60 * 60 * 24 * 365));
      return isPositive ? `${years} year${years === 1 ? '' : 's'} ago` : `in ${years} year${years === 1 ? '' : 's'}`;
    }
  }

  // Get ISO week number (1-53)
  weekNumber(): number {
    const date = new Date(this.date);
    if (this.isUTC) {
      date.setUTCHours(0, 0, 0, 0);
      // Thursday in current week decides the year
      date.setUTCDate(date.getUTCDate() + 3 - (date.getUTCDay() + 6) % 7);
      // January 4 is always in week 1
      const week1 = new Date(date.getUTCFullYear(), 0, 4);
      week1.setUTCHours(0, 0, 0, 0);
      // Adjust to Thursday in week 1 and count number of weeks from date to week1
      return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getUTCDay() + 6) % 7) / 7);
    } else {
      date.setHours(0, 0, 0, 0);
      // Thursday in current week decides the year
      date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
      // January 4 is always in week 1
      const week1 = new Date(date.getFullYear(), 0, 4);
      week1.setHours(0, 0, 0, 0);
      // Adjust to Thursday in week 1 and count number of weeks from date to week1
      return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
    }
  }

  // Get ISO week-numbering year
  weekYear(): number {
    const date = new Date(this.date);
    date.setUTCHours(0, 0, 0, 0);
    // Thursday in current week decides the year
    date.setUTCDate(date.getUTCDate() + 3 - ((date.getUTCDay() + 6) % 7));
    return date.getUTCFullYear();
  }

  // Check if date is weekend (Saturday or Sunday)
  isWeekend(): boolean {
    const day = this.isUTC ? this.date.getUTCDay() : this.date.getDay();
    return day === 0 || day === 6;  // 0 is Sunday, 6 is Saturday
  }

  // Add business days (skipping weekends)
  addBusinessDays(days: number): DateTime {
    let date = new Date(this.date);
    let remaining = days;
    const direction = days >= 0 ? 1 : -1;

    while (remaining !== 0) {
      // Move the date by one day in the specified direction
      if (this.isUTC) {
        date.setUTCDate(date.getUTCDate() + direction);
        const dayOfWeek = date.getUTCDay();
        // Only decrement remaining if we're on a business day
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          remaining -= direction;
        }
      } else {
        date.setDate(date.getDate() + direction);
        const dayOfWeek = date.getDay();
        // Only decrement remaining if we're on a business day
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          remaining -= direction;
        }
      }
    }

    return new DateTime(date, this.isUTC);
  }

  // Calculate relative time from now
  fromNow(options: FromNowOptions = {}): string {
    const now = DateTime.now();
    const diffMs = this.diff(now).getMilliseconds();
    
    // Handle past vs future
    const isPast = diffMs < 0;
    const absDiff = Math.abs(diffMs);
    
    // Handle special cases first
    if (options.cutoff) {
      if (options.cutoff === RelativeCutoff.MomentAgo && absDiff < 1000) {
        return 'a moment ago';
      }
      if (options.cutoff === RelativeCutoff.Yesterday && absDiff < 86400000) {
        return isPast ? 'yesterday' : 'tomorrow';
      }
      if (options.cutoff === RelativeCutoff.LastWeek && absDiff < 604800000) {
        return isPast ? 'last week' : 'next week';
      }
    }
    
    // Handle specific unit
    if (options.unit) {
      const unit = options.unit;
      const value = Math.floor(absDiff / this.getUnitMilliseconds(unit));
      return this.formatRelativeTime(value, unit, isPast, options);
    }
    
    // Handle granularity
    if (options.granularity) {
      const units = options.granularity.split(' ');
      let remainingMs = absDiff;
      const parts = [];
      
      for (const unit of units) {
        const unitMs = this.getUnitMilliseconds(unit as RelativeUnit);
        const value = Math.floor(remainingMs / unitMs);
        if (value > 0) {
          parts.push(this.formatRelativeTime(value, unit as RelativeUnit, isPast, { ...options, isPartOfGranular: true }));
          remainingMs %= unitMs;
        }
      }
      
      if (parts.length === 0) {
        return this.formatRelativeTime(0, RelativeUnit.Seconds, isPast, options);
      }
      
      return parts.join(' ');
    }
    
    // Default behavior - use largest unit
    const units = [RelativeUnit.Years, RelativeUnit.Months, RelativeUnit.Weeks, 
                   RelativeUnit.Days, RelativeUnit.Hours, RelativeUnit.Minutes, 
                   RelativeUnit.Seconds];
    
    for (const unit of units) {
      const value = Math.floor(absDiff / this.getUnitMilliseconds(unit));
      if (value > 0) {
        return this.formatRelativeTime(value, unit, isPast, options);
      }
    }
    
    return this.formatRelativeTime(0, RelativeUnit.Seconds, isPast, options);
  }
  
  private getUnitMilliseconds(unit: RelativeUnit): number {
    switch (unit) {
      case RelativeUnit.Years:
        return 31536000000; // 365 days
      case RelativeUnit.Months:
        return 2592000000; // 30 days
      case RelativeUnit.Weeks:
        return 604800000; // 7 days
      case RelativeUnit.Days:
        return 86400000; // 24 hours
      case RelativeUnit.Hours:
        return 3600000; // 60 minutes
      case RelativeUnit.Minutes:
        return 60000; // 60 seconds
      case RelativeUnit.Seconds:
        return 1000; // 1000 milliseconds
      default:
        return 1;
    }
  }
  
  private formatRelativeTime(value: number, unit: RelativeUnit, isPast: boolean, options: FromNowOptions & { isPartOfGranular?: boolean } = {}): string {
    const { style = 'long', locale = 'en', isPartOfGranular = false } = options;
    
    // Use Intl.RelativeTimeFormat for proper localization
    const formatter = new Intl.RelativeTimeFormat(locale, { 
      style, 
      numeric: value === 1 ? 'auto' : 'always'
    });
    
    // Convert RelativeUnit to RelativeTimeFormatUnit
    const unitMap: Record<RelativeUnit, Intl.RelativeTimeFormatUnit> = {
      [RelativeUnit.Years]: 'year',
      [RelativeUnit.Months]: 'month',
      [RelativeUnit.Weeks]: 'week',
      [RelativeUnit.Days]: 'day',
      [RelativeUnit.Hours]: 'hour',
      [RelativeUnit.Minutes]: 'minute',
      [RelativeUnit.Seconds]: 'second'
    };
    
    const formatUnit = unitMap[unit];
    const formatValue = isPast ? -value : value;
    
    // For granularity parts, we want to format without the relative indicators
    if (isPartOfGranular) {
      const formatted = formatter.formatToParts(formatValue, formatUnit);
      const valuePart = formatted.find(part => part.type === 'integer')?.value || value.toString();
      const unitPart = formatted.find(part => part.type === 'literal' && part.value.trim())?.value.trim() || formatUnit;
      return `${valuePart} ${unitPart}`;
    }
    
    return formatter.format(formatValue, formatUnit);
  }

  toNow(options: { style?: 'long' | 'short' | 'narrow', locale?: string } = {}): string {
    return DateTime.now().from(this, options);
  }

  from(other: DateTime, options: { style?: 'long' | 'short' | 'narrow', locale?: string } = {}): string {
    const diff = this.diff(other);
    const { style = 'long', locale = 'en' } = options;
    
    const formatter = new Intl.RelativeTimeFormat(locale, { style });
    const diffMs = diff.getMilliseconds();
    
    if (Math.abs(diffMs) < 1000) {
      return formatter.format(0, 'seconds');
    }
    
    const units: [TimeUnit, Intl.RelativeTimeFormatUnit][] = [
      [TimeUnit.Years, 'years'],
      [TimeUnit.Months, 'months'],
      [TimeUnit.Weeks, 'weeks'],
      [TimeUnit.Days, 'days'],
      [TimeUnit.Hours, 'hours'],
      [TimeUnit.Minutes, 'minutes'],
      [TimeUnit.Seconds, 'seconds']
    ];
    
    for (const [unit, relativeUnit] of units) {
      const value = this.diff(other, unit);
      if (Math.abs(value) >= 1) {
        return formatter.format(-value, relativeUnit);
      }
    }
    
    return formatter.format(0, 'seconds');
  }

  to(other: DateTime, options: { style?: 'long' | 'short' | 'narrow', locale?: string } = {}): string {
    return other.from(this, options);
  }

  calendar(options: { locale?: string } = {}): string {
    const now = DateTime.now();
    const today = now.startOf('day');
    const tomorrow = today.add(1, TimeUnit.Days);
    const yesterday = today.subtract(1, TimeUnit.Days);
    const nextWeek = today.add(7, TimeUnit.Days);
    const lastWeek = today.subtract(7, TimeUnit.Days);
    
    const { locale = 'en' } = options;
    const timeFormat = locale === 'es' ? 'HH:mm' : 'HH:mm';
    
    if (this.isSame(today, 'day')) {
      return `today at ${this.format(timeFormat)}`;
    }
    if (this.isSame(tomorrow, 'day')) {
      return `tomorrow at ${this.format(timeFormat)}`;
    }
    if (this.isSame(yesterday, 'day')) {
      return `yesterday at ${this.format(timeFormat)}`;
    }
    if (this.isAfter(lastWeek) && this.isBefore(today)) {
      return `last ${this.format('dddd')} at ${this.format(timeFormat)}`;
    }
    if (this.isAfter(today) && this.isBefore(nextWeek)) {
      return `${this.format('dddd')} at ${this.format(timeFormat)}`;
    }
    
    return this.format('YYYY-MM-DD HH:mm');
  }

  isSame(other: DateTime, unit: 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second'): boolean {
    const startThis = this.startOf(unit);
    const startOther = other.startOf(unit);
    return startThis.getTime() === startOther.getTime();
  }

  // ✅ Start of time unit
  startOf(unit: 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second'): DateTime {
    const date = new Date(this.date);
    switch (unit) {
      case 'year':
        if (this.isUTC) {
          date.setUTCMonth(0, 1);
          date.setUTCHours(0, 0, 0, 0);
        } else {
          date.setMonth(0, 1);
          date.setHours(0, 0, 0, 0);
        }
        break;
      case 'month':
        if (this.isUTC) {
          date.setUTCDate(1);
          date.setUTCHours(0, 0, 0, 0);
        } else {
          date.setDate(1);
          date.setHours(0, 0, 0, 0);
        }
        break;
      case 'week':
        const day = this.isUTC ? date.getUTCDay() : date.getDay();
        if (this.isUTC) {
          date.setUTCDate(date.getUTCDate() - day);
          date.setUTCHours(0, 0, 0, 0);
        } else {
          date.setDate(date.getDate() - day);
          date.setHours(0, 0, 0, 0);
        }
        break;
      case 'day':
        if (this.isUTC) {
          date.setUTCHours(0, 0, 0, 0);
        } else {
          date.setHours(0, 0, 0, 0);
        }
        break;
      case 'hour':
        if (this.isUTC) {
          date.setUTCMinutes(0, 0, 0);
        } else {
          date.setMinutes(0, 0, 0);
        }
        break;
      case 'minute':
        if (this.isUTC) {
          date.setUTCSeconds(0, 0);
        } else {
          date.setSeconds(0, 0);
        }
        break;
      case 'second':
        if (this.isUTC) {
          date.setUTCMilliseconds(0);
        } else {
          date.setMilliseconds(0);
        }
        break;
    }
    return new DateTime(date, this.isUTC);
  }

  // ✅ End of time unit
  endOf(unit: 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second'): DateTime {
    const date = new Date(this.date);
    switch (unit) {
      case 'year':
        if (this.isUTC) {
          date.setUTCMonth(11, 31);
          date.setUTCHours(23, 59, 59, 999);
        } else {
          date.setMonth(11, 31);
          date.setHours(23, 59, 59, 999);
        }
        break;
      case 'month':
        if (this.isUTC) {
          date.setUTCMonth(date.getUTCMonth() + 1, 0);
          date.setUTCHours(23, 59, 59, 999);
        } else {
          date.setMonth(date.getMonth() + 1, 0);
          date.setHours(23, 59, 59, 999);
        }
        break;
      case 'week':
        const day = this.isUTC ? date.getUTCDay() : date.getDay();
        if (this.isUTC) {
          date.setUTCDate(date.getUTCDate() + (6 - day));
          date.setUTCHours(23, 59, 59, 999);
        } else {
          date.setDate(date.getDate() + (6 - day));
          date.setHours(23, 59, 59, 999);
        }
        break;
      case 'day':
        if (this.isUTC) {
          date.setUTCHours(23, 59, 59, 999);
        } else {
          date.setHours(23, 59, 59, 999);
        }
        break;
      case 'hour':
        if (this.isUTC) {
          date.setUTCMinutes(59, 59, 999);
        } else {
          date.setMinutes(59, 59, 999);
        }
        break;
      case 'minute':
        if (this.isUTC) {
          date.setUTCSeconds(59, 999);
        } else {
          date.setSeconds(59, 999);
        }
        break;
      case 'second':
        if (this.isUTC) {
          date.setUTCMilliseconds(999);
        } else {
          date.setMilliseconds(999);
        }
        break;
    }
    return new DateTime(date, this.isUTC);
  }

  // ✅ Compare dates
  isSameOrBefore(other: DateTime): boolean {
    return this.date <= other.date;
  }

  isSameOrAfter(other: DateTime): boolean {
    return this.date >= other.date;
  }

  isBefore(other: DateTime): boolean {
    return this.date < other.date;
  }

  isAfter(other: DateTime): boolean {
    return this.date > other.date;
  }

  isSame(other: DateTime): boolean {
    return this.date.getTime() === other.date.getTime();
  }

  equals(other: DateTime): boolean {
    return this.isSame(other);
  }

  // ✅ Get date components
  getDate(): number {
    return this.date.getDate();
  }

  getMonth(): number {
    return this.date.getMonth();
  }

  getYear(): number {
    return this.date.getFullYear();
  }

  toDate(): Date {
    return new Date(this.date.getTime());
  }

  private static isUTCString(input: string): boolean {
    // Check if the string ends with 'Z' or has a timezone offset (+/-HH:mm)
    return /Z$|[+-]\d{2}:?\d{2}$/.test(input);
  }
}

// Helper function to parse a date string
function parseDate(input: string): Date | null {
  const date = new Date(input);
  return isNaN(date.getTime()) ? null : date;
}

// Helper function to check if a string is in UTC format
function isUTCString(input: string): boolean {
  // Check if the string ends with 'Z' or has a timezone offset (+/-HH:mm)
  return /Z$|[+-]\d{2}:?\d{2}$/.test(input);
}