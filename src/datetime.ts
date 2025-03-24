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
  add(amount: number | DateTime, unit?: RelativeUnit): DateTime {
    // If amount is a DateTime, we're adding durations
    if (amount instanceof DateTime) {
      const newDate = new Date(this.date.getTime() + amount.getTime());
      return new DateTime(newDate, this.isUTC); // Inherit isUTC from LHS
    }

    // If amount is a number, we're adding a specific unit
    if (typeof amount !== 'number' || !unit) {
      throw new Error('Invalid arguments for add()');
    }

    const newDate = new Date(this.date);
    
    switch (unit) {
      case RelativeUnit.Years:
        const yearCurrentDay = this.isUTC ? newDate.getUTCDate() : newDate.getDate();
        if (this.isUTC) {
          newDate.setUTCFullYear(newDate.getUTCFullYear() + amount);
          // Handle February 29th in leap years
          const newDay = newDate.getUTCDate();
          if (newDay !== yearCurrentDay) {
            // We moved to a non-leap year, clamp to February 28th
            newDate.setUTCDate(0); // Move to last day of previous month
          }
        } else {
          newDate.setFullYear(newDate.getFullYear() + amount);
          // Handle February 29th in leap years
          const newDay = newDate.getDate();
          if (newDay !== yearCurrentDay) {
            // We moved to a non-leap year, clamp to February 28th
            newDate.setDate(0); // Move to last day of previous month
          }
        }
        break;

      case RelativeUnit.Months:
        const monthCurrentDay = this.date.getDate();
        newDate.setMonth(newDate.getMonth() + amount);
        
        // If the new date's day is different from the original day,
        // it means we've moved into a month with fewer days
        if (newDate.getDate() !== monthCurrentDay) {
          // Set to last day of previous month
          newDate.setDate(0);
        }
        break;

      case RelativeUnit.Weeks:
        if (this.isUTC) {
          newDate.setUTCDate(newDate.getUTCDate() + amount * 7);
        } else {
          newDate.setDate(newDate.getDate() + amount * 7);
        }
        break;

      case RelativeUnit.Days:
        if (this.isUTC) {
          newDate.setUTCDate(newDate.getUTCDate() + amount);
        } else {
          newDate.setDate(newDate.getDate() + amount);
        }
        break;

      case RelativeUnit.Hours:
        newDate.setTime(newDate.getTime() + amount * 3600000);
        break;

      case RelativeUnit.Minutes:
        newDate.setTime(newDate.getTime() + amount * 60000);
        break;

      case RelativeUnit.Seconds:
        newDate.setTime(newDate.getTime() + amount * 1000);
        break;
    }
    return new DateTime(newDate, this.isUTC); // Inherit isUTC from LHS
  }

  // ✅ Subtract time (uses `add()` with negative values)
  subtract(value: number | DateTime, unit?: RelativeUnit): DateTime {
    if (value instanceof DateTime) {
      const newDate = new Date(this.date.getTime() - value.getTime());
      return new DateTime(newDate, this.isUTC); // Inherit isUTC from LHS
    }
    return this.add(-value, unit);
  }

// ✅ Overload signatures
  diff(other: DateTime, unit: RelativeUnit): number;
diff(other: DateTime): Duration;

// ✅ Single implementation that supports both
  diff(other: DateTime, unit?: RelativeUnit): number | Duration {
    const thisDate = this.date;
    const otherDate = other.date;
    
    // Use UTC timestamps to avoid DST issues
    const thisUTC = Date.UTC(
      thisDate.getUTCFullYear(),
      thisDate.getUTCMonth(),
      thisDate.getUTCDate(),
      thisDate.getUTCHours(),
      thisDate.getUTCMinutes(),
      thisDate.getUTCSeconds(),
      thisDate.getUTCMilliseconds()
    );
    
    const otherUTC = Date.UTC(
      otherDate.getUTCFullYear(),
      otherDate.getUTCMonth(),
      otherDate.getUTCDate(),
      otherDate.getUTCHours(),
      otherDate.getUTCMinutes(),
      otherDate.getUTCSeconds(),
      otherDate.getUTCMilliseconds()
    );
    
    const diffMs = thisUTC - otherUTC;
    
    if (!unit) {
      return Duration.from(diffMs, TimeUnit.Milliseconds);
    }

  switch (unit) {
      case RelativeUnit.Years:
        return thisDate.getUTCFullYear() - otherDate.getUTCFullYear();
      case RelativeUnit.Months:
        return (thisDate.getUTCFullYear() - otherDate.getUTCFullYear()) * 12 + 
               (thisDate.getUTCMonth() - otherDate.getUTCMonth());
      case RelativeUnit.Weeks:
        return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
      case RelativeUnit.Days: {
        // For days, we need to handle leap years correctly
        const startDate = new Date(Math.min(thisUTC, otherUTC));
        const endDate = new Date(Math.max(thisUTC, otherUTC));
        let days = 0;
        const tempDate = new Date(startDate);
        
        while (tempDate < endDate) {
          tempDate.setUTCDate(tempDate.getUTCDate() + 1);
          days++;
        }
        
        // If we're counting from a leap year day to a non-leap year day,
        // we need to adjust the count
        const isLeapYearStart = startDate.getUTCFullYear() % 4 === 0 && 
                              (startDate.getUTCFullYear() % 100 !== 0 || startDate.getUTCFullYear() % 400 === 0) &&
                              startDate.getUTCMonth() === 1 && startDate.getUTCDate() === 29;
        const isNonLeapYearEnd = endDate.getUTCFullYear() % 4 !== 0 && 
                                endDate.getUTCMonth() === 1 && endDate.getUTCDate() === 28;
        
        if (isLeapYearStart && isNonLeapYearEnd) {
          days++; // Add an extra day to account for the leap year day
        }
        
        return thisUTC > otherUTC ? days : -days;
      }
      case RelativeUnit.Hours:
        return Math.floor(diffMs / (60 * 60 * 1000));
      case RelativeUnit.Minutes:
        return Math.floor(diffMs / (60 * 1000));
      case RelativeUnit.Seconds:
        return Math.floor(diffMs / 1000);
      default:
      return diffMs;
    }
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
      if (this.isUTC) {
        date.setUTCDate(date.getUTCDate() + direction);
        const day = date.getUTCDay();
        if (day !== 0 && day !== 6) {  // 0 is Sunday, 6 is Saturday
          remaining -= direction;
        }
      } else {
        date.setDate(date.getDate() + direction);
        const day = date.getDay();
        if (day !== 0 && day !== 6) {  // 0 is Sunday, 6 is Saturday
          remaining -= direction;
        }
      }
    }

    return new DateTime(date, this.isUTC);
  }

  // Calculate relative time from now
  fromNow(options: { granularity?: string; cutoff?: RelativeCutoff; unit?: RelativeUnit } = {}): string {
    const now = new Date();
    const diff = now.getTime() - this.date.getTime();
    const absDiff = Math.abs(diff);
    const isPositive = diff > 0;

    // Handle cutoffs
    if (options.cutoff) {
      const daysDiff = Math.floor(absDiff / (24 * 60 * 60 * 1000));
      if (options.cutoff === RelativeCutoff.Yesterday && daysDiff === 1) {
        return isPositive ? 'yesterday' : 'tomorrow';
      }
      if (options.cutoff === RelativeCutoff.LastWeek && daysDiff >= 7 && daysDiff < 14) {
        return isPositive ? 'last week' : 'next week';
      }
      if (options.cutoff === RelativeCutoff.MomentAgo && absDiff < 60000) {
        return isPositive ? 'a moment ago' : 'in a moment';
      }
    }

    // Handle very short durations
    if (absDiff < 60000) { // Less than 1 minute
      return isPositive ? 'a few seconds ago' : 'in a few seconds';
    }

    // Handle specific unit
    if (options.unit) {
      const value = this.getValueInUnit(absDiff, options.unit);
      const formattedUnit = this.formatUnit(value, options.unit);
      return isPositive ? `${formattedUnit} ago` : `in ${formattedUnit}`;
    }

    // Handle granularity
    if (options.granularity) {
      const units = options.granularity.split(' ') as RelativeUnit[];
      const parts: string[] = [];
      let remainingDiff = absDiff;
      
      for (const unit of units) {
        const value = this.getValueInUnit(remainingDiff, unit);
        if (value > 0 || parts.length > 0) {
          parts.push(this.formatUnit(value, unit));
          remainingDiff -= value * this.getUnitInMs(unit);
        }
      }
      
      const formattedParts = parts.join(' ');
      return isPositive ? `${formattedParts} ago` : `in ${formattedParts}`;
    }

    // Default behavior - use most appropriate unit
    const units: RelativeUnit[] = [
      RelativeUnit.Years,
      RelativeUnit.Months,
      RelativeUnit.Weeks,
      RelativeUnit.Days,
      RelativeUnit.Hours,
      RelativeUnit.Minutes,
      RelativeUnit.Seconds
    ];
    for (const unit of units) {
      const value = this.getValueInUnit(absDiff, unit);
      if (value >= 1 || unit === RelativeUnit.Seconds) {
        return isPositive ? `${this.formatUnit(value, unit)} ago` : `in ${this.formatUnit(value, unit)}`;
      }
    }

    return isPositive ? 'a moment ago' : 'in a moment';
  }

  private getValueInUnit(diff: number, unit: RelativeUnit): number {
    switch (unit) {
      case RelativeUnit.Years:
        return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
      case RelativeUnit.Months:
        return Math.floor(diff / (30.44 * 24 * 60 * 60 * 1000));
      case RelativeUnit.Weeks:
        return Math.floor(diff / (7 * 24 * 60 * 60 * 1000));
      case RelativeUnit.Days:
        return Math.floor(diff / (24 * 60 * 60 * 1000));
      case RelativeUnit.Hours:
        return Math.floor(diff / (60 * 60 * 1000));
      case RelativeUnit.Minutes:
        return Math.floor(diff / (60 * 1000));
      case RelativeUnit.Seconds:
        return Math.floor(diff / 1000);
      default:
        return 0;
    }
  }

  private formatUnit(value: number, unit: RelativeUnit): string {
    if (value === 1) {
      return 'a ' + this.getUnitName(unit);
    }
    return value + ' ' + this.getUnitName(unit) + (value === 1 ? '' : 's');
  }

  private getUnitName(unit: RelativeUnit): string {
    switch (unit) {
      case RelativeUnit.Years:
        return 'year';
      case RelativeUnit.Months:
        return 'month';
      case RelativeUnit.Weeks:
        return 'week';
      case RelativeUnit.Days:
        return 'day';
      case RelativeUnit.Hours:
        return 'hour';
      case RelativeUnit.Minutes:
        return 'minute';
      case RelativeUnit.Seconds:
        return 'second';
      default:
        return '';
    }
  }

  private getUnitInMs(unit: RelativeUnit): number {
    switch (unit) {
      case RelativeUnit.Years:
        return 365.25 * 24 * 60 * 60 * 1000;
      case RelativeUnit.Months:
        return 30.44 * 24 * 60 * 60 * 1000;
      case RelativeUnit.Weeks:
        return 7 * 24 * 60 * 60 * 1000;
      case RelativeUnit.Days:
        return 24 * 60 * 60 * 1000;
      case RelativeUnit.Hours:
        return 60 * 60 * 1000;
      case RelativeUnit.Minutes:
        return 60 * 1000;
      case RelativeUnit.Seconds:
        return 1000;
      default:
        return 0;
    }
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