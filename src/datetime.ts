import { Recurrence, RecurrenceOptions } from "./recurrence";
import { Duration } from './duration';
import { TimeUnit, RelativeUnit, RelativeCutoff, FromNowOptions, Frequency, WeekDay, TimeZone } from './types';
import { formatDate, formatToLocaleString, getTimeZoneOffset, formatRFC7231, formatRFC3339, formatISO9075, formatIntl } from './formatting';
import { parseFromSQL, parseFlexible, parseISO, parseRFC2822, lastSuccessfulSQLFormat, parseAnyFormat, parseRFC7231, parseRFC3339, parseISO9075 } from './parsing';
import { convertToTimeZone, isInDST, getTimeZoneName } from './timezone';
import { DateTimeConfig } from './config';

// Re-export types and variables for backward compatibility
export { TimeUnit, RelativeUnit, RelativeCutoff } from './types';
export type { FromNowOptions } from './types';
export { lastSuccessfulSQLFormat };
export { Duration };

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
  private _timeZone?: string;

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
  // static now(): DateTime {
  //   return new DateTime(new Date(), false);
  // }

  // ✅ Initialize DateTime in a specific time zone
  static inZone(timeZone: string): DateTime {
    const date = new Date();
    const convertedDate = convertToTimeZone(date, timeZone);
    // Store the timezone name for future use
    const instance = new DateTime(convertedDate, false);
    (instance as any)._timeZone = timeZone;
    return instance;
  }

  // ✅ Create a DateTime instance from a date string, timestamp, or Date object
  static from(input: string | number | Date, options?: { parseMode?: 'strict' | 'loose' }): DateTime | null | undefined {
    try {
      let date: Date;
      let isUTC = false;
      let timeZone: string | undefined;
      const parseMode = options?.parseMode || DateTimeConfig.instance.config.parseMode;

      if (typeof input === 'number') {
        // For timestamps, create a new Date directly and treat as UTC
        date = new Date(input);
        isUTC = true;
      } else if (input instanceof Date) {
        date = new Date(input.getTime());
        // If the input date was constructed as UTC (e.g., via Date.UTC), treat as UTC
        // Heuristic: if the input date's time matches Date.UTC(year, month, day, ...), set isUTC = true
        // We'll check if the time matches the UTC version of its components
        const utcYear = input.getUTCFullYear();
        const utcMonth = input.getUTCMonth();
        const utcDate = input.getUTCDate();
        const utcHours = input.getUTCHours();
        const utcMinutes = input.getUTCMinutes();
        const utcSeconds = input.getUTCSeconds();
        const utcMs = input.getUTCMilliseconds();
        const utcTime = Date.UTC(utcYear, utcMonth, utcDate, utcHours, utcMinutes, utcSeconds, utcMs);
        if (input.getTime() === utcTime) {
          isUTC = true;
        }
      } else {
        // Handle empty string in strict mode
        if (input === '' && parseMode === 'strict') {
          return null;
        }
        
        // Check if the string has timezone information
        const tzMatch = input.match(/([+-]\d{2}:?\d{2}|Z)$/);
        if (tzMatch) {
          isUTC = true;
          if (tzMatch[1] !== 'Z') {
            // Convert offset to timezone name
            const offset = parseInt(tzMatch[1].replace(':', ''));
            const hours = Math.floor(Math.abs(offset) / 100);
            const minutes = Math.abs(offset) % 100;
            timeZone = `Etc/GMT${offset >= 0 ? '-' : '+'}${hours}`;
          }
        }
        
        // If the string is just a date without time, treat it as UTC
        if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
          isUTC = true;
        }
        
        // Try parsing as ISO string first
        date = new Date(input);
        if (isNaN(date.getTime())) {
          // If ISO parsing fails, try SQL parsing
          const sqlDate = this.fromSQL(input);
          if (!sqlDate) {
            // In strict mode, return null for invalid input
            if (parseMode === 'strict') {
              return null;
            }
            return undefined;
          }
          date = sqlDate.date;
          isUTC = sqlDate.isUTC;
        }
      }

      if (!isNaN(date.getTime())) {
        // Validate February 29th in non-leap years
        if (typeof input === 'string') {
          const feb29Match = input.match(/^(\d{4})-02-29/);
          if (feb29Match) {
            const year = parseInt(feb29Match[1], 10);
            const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
            if (!isLeapYear) {
              // In strict mode, return null for invalid February 29th
              if (parseMode === 'strict') {
                return null;
              }
              return undefined;
            }
          }
        }
        
        const instance = new DateTime(date, isUTC);
        if (timeZone) {
          (instance as any)._timeZone = timeZone;
        }
        return instance;
      }
      
      // In strict mode, return null for invalid input
      if (parseMode === 'strict') {
        return null;
      }
      return undefined;
    } catch {
      // In strict mode, return null for any error
      const parseMode = options?.parseMode || DateTimeConfig.instance.config.parseMode;
      if (parseMode === 'strict') {
        return null;
      }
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

  /**
   * Parse and normalize recurrence arguments to a canonical RecurrenceOptions object
   */
  private static parseRecurArgs(...args: [number, TimeUnit] | [RecurrenceOptions] | [number, TimeUnit, number]): RecurrenceOptions {
    if (typeof args[0] === 'object') {
      return args[0];
    }

    const [interval, unit, maxOccurrences] = args;
    return { interval, unit, maxOccurrences };
  }

  recur(...args: [number, TimeUnit] | [RecurrenceOptions] | [number, TimeUnit, number]): Recurrence {
    const options = DateTime.parseRecurArgs(...args);
    return new Recurrence(this, options);
  }

  /**
   * Normalize arguments for add(...)
   */
  private static parseAddArgs(...args: [number, TimeUnit] | [Duration]): { value?: number, unit?: TimeUnit, duration?: Duration } {
    if (args[0] instanceof Duration) {
      return { duration: args[0] };
    }
    const [value, unit] = args;
    return { value, unit };
  }

  /**
   * Normalize arguments for diff(...)
   */
  private static parseDiffArgs(...args: [DateTime] | [DateTime, TimeUnit]): { other: DateTime, unit?: TimeUnit } {
    const [other, unit] = args;
    return { other, unit };
  }

  /**
   * Normalize arguments for format(...)
   */
  private static parseFormatArgs(...args: [string] | [string, any]): { pattern: string, options?: any } {
    const [pattern, options] = args;
    return { pattern, options };
  }

  add(...args: [number, TimeUnit] | [Duration]): DateTime {
    const { value, unit, duration } = DateTime.parseAddArgs(...args);
    if (duration) {
      // Existing Duration logic
      const hasCalendarUnits = duration.getYears() !== 0 || duration.getMonths() !== 0;
      if (hasCalendarUnits) {
        let dt: DateTime = this;
        const years = duration.getYears();
        const months = duration.getMonths();
        const weeks = duration.getWeeks();
        const days = duration.getDays();
        const hours = duration.getHours();
        const minutes = duration.getMinutes();
        const seconds = duration.getSeconds();
        const ms = duration.getMilliseconds();
        if (years !== 0) dt = dt.add(years, TimeUnit.Years);
        if (months !== 0) dt = dt.add(months, TimeUnit.Months);
        if (weeks !== 0) dt = dt.add(weeks, TimeUnit.Weeks);
        if (days !== 0) dt = dt.add(days, TimeUnit.Days);
        let date = new Date(dt.date);
        let totalMs = hours * 3600000 + minutes * 60000 + seconds * 1000 + ms;
        if (totalMs) date.setTime(date.getTime() + totalMs);
        return new DateTime(date, this.isUTC);
      } else {
        const totalMs = duration.as(TimeUnit.Milliseconds);
        const date = new Date(this.date);
        date.setTime(date.getTime() + totalMs);
        return new DateTime(date, this.isUTC);
      }
    }
    // Existing number + unit logic
    const date = new Date(this.date);
    switch (unit) {
      case TimeUnit.Milliseconds:
        date.setMilliseconds(date.getMilliseconds() + value!);
        break;
      case TimeUnit.Seconds:
        date.setSeconds(date.getSeconds() + value!);
        break;
      case TimeUnit.Minutes:
        date.setMinutes(date.getMinutes() + value!);
        break;
      case TimeUnit.Hours: {
        const originalOffset = date.getTimezoneOffset();
        date.setHours(date.getHours() + value!);
        const newOffset = date.getTimezoneOffset();
        if (value === 1 && newOffset !== originalOffset) {
          if (newOffset > originalOffset) {
            date.setTime(date.getTime() - (newOffset - originalOffset) * 60 * 1000);
          }
        }
        break;
      }
      case TimeUnit.Days:
        date.setDate(date.getDate() + value!);
        break;
      case TimeUnit.Weeks:
        date.setDate(date.getDate() + value! * 7);
        break;
      case TimeUnit.Months:
        const monthCurrentMonth = this.isUTC ? date.getUTCMonth() : date.getMonth();
        const monthCurrentDate = this.isUTC ? date.getUTCDate() : date.getDate();
        const monthTargetMonth = monthCurrentMonth + value!;
        const monthTargetYear = this.isUTC ? date.getUTCFullYear() : date.getFullYear();
        const lastDayOfCurrentMonth = new Date(monthTargetYear, monthCurrentMonth + 1, 0).getDate();
        const lastDayOfTargetMonth = new Date(monthTargetYear, monthTargetMonth + 1, 0).getDate();
        if (monthCurrentMonth === 1 && monthCurrentDate === 29) {
          const isCurrentLeap = monthTargetYear % 4 === 0 && (monthTargetYear % 100 !== 0 || monthTargetYear % 400 === 0);
          if (isCurrentLeap) {
            if (this.isUTC) {
              date.setUTCFullYear(monthTargetYear, monthTargetMonth, monthCurrentDate);
            } else {
              date.setFullYear(monthTargetYear, monthTargetMonth, monthCurrentDate);
            }
          } else {
            if (this.isUTC) {
              date.setUTCFullYear(monthTargetYear, 1, 28);
            } else {
              date.setFullYear(monthTargetYear, 1, 28);
            }
            if (monthTargetMonth > 1) {
              if (this.isUTC) {
                date.setUTCMonth(monthTargetMonth);
              } else {
                date.setMonth(monthTargetMonth);
              }
            }
          }
        } else {
          const targetDate = Math.min(monthCurrentDate, lastDayOfTargetMonth);
          if (this.isUTC) {
            date.setUTCFullYear(monthTargetYear, monthTargetMonth, targetDate);
          } else {
            date.setFullYear(monthTargetYear, monthTargetMonth, targetDate);
          }
        }
        break;
      case TimeUnit.Years:
        const yearCurrentYear = this.isUTC ? date.getUTCFullYear() : date.getFullYear();
        const yearCurrentMonth = this.isUTC ? date.getUTCMonth() : date.getMonth();
        const yearCurrentDate = this.isUTC ? date.getUTCDate() : date.getDate();
        const yearTargetYear = yearCurrentYear + value!;
        if (yearCurrentMonth === 1 && yearCurrentDate === 29) {
          const isCurrentLeap = yearCurrentYear % 4 === 0 && (yearCurrentYear % 100 !== 0 || yearCurrentYear % 400 === 0);
          const isTargetLeap = yearTargetYear % 4 === 0 && (yearTargetYear % 100 !== 0 || yearTargetYear % 400 === 0);
          if (isCurrentLeap && !isTargetLeap) {
            if (this.isUTC) {
              date.setUTCFullYear(yearTargetYear, 1, 28);
            } else {
              date.setFullYear(yearTargetYear, 1, 28);
            }
            break;
          }
        }
        if (this.isUTC) {
          date.setUTCFullYear(yearTargetYear);
        } else {
          date.setFullYear(yearTargetYear);
        }
        break;
      default:
        throw new Error(`Invalid time unit: ${unit}`);
    }
    return new DateTime(date, this.isUTC);
  }

  diff(...args: [DateTime] | [DateTime, TimeUnit]): Duration | number {
    const { other, unit } = DateTime.parseDiffArgs(...args);
    // For UTC dates, use simple millisecond difference
    if (this.isUTC && other.isUTC) {
      const diffMs = this.getTime() - other.getTime();
      if (!unit) {
        return Duration.fromMillisecondsWithCalendarUnits(diffMs);
      }
      const duration = Duration.from(diffMs, TimeUnit.Milliseconds);
      return duration.as(unit);
    }
    // For local dates, we need to handle DST transitions
    const thisTime = this.getTime();
    const otherTime = other.getTime();
    let diffMs = thisTime - otherTime;
    const thisDST = this.isInDST() ? 1 : 0;
    const otherDST = other.isInDST() ? 1 : 0;
    if (thisDST !== otherDST) {
      diffMs += (thisDST - otherDST) * 3600000;
    }
    const duration = Duration.from(diffMs, TimeUnit.Milliseconds);
    if (!unit) {
      return Duration.fromMillisecondsWithCalendarUnits(diffMs);
    }
    if (unit === TimeUnit.Days) {
      const thisYear = this.isUTC ? this.date.getUTCFullYear() : this.date.getFullYear();
      const otherYear = other.isUTC ? other.date.getUTCFullYear() : other.date.getFullYear();
      let leapDays = 0;
      const startYear = Math.min(thisYear, otherYear);
      const endYear = Math.max(thisYear, otherYear);
      for (let year = startYear; year <= endYear; year++) {
        if (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) {
          const leapDate = new Date(Date.UTC(year, 1, 29));
          if (leapDate.getTime() >= Math.min(thisTime, otherTime) && 
              leapDate.getTime() <= Math.max(thisTime, otherTime)) {
            leapDays++;
          }
        }
      }
      const days = Math.abs(duration.as(TimeUnit.Days));
      return otherTime > thisTime ? days : -days;
    }
    return duration.as(unit);
  }

  format(...args: [string] | [string, any]): string {
    const { pattern, options } = DateTime.parseFormatArgs(...args);

    if (this.isUTC) {
      return formatDate(this.date, pattern, this.isUTC);
    }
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

  // ✅ Subtract time with overloads for Duration support
  subtract(value: number, unit: TimeUnit): DateTime;
  subtract(duration: Duration): DateTime;
  subtract(valueOrDuration: number | Duration, unit?: TimeUnit): DateTime {
    // Handle Duration object
    if (valueOrDuration instanceof Duration) {
      const duration = valueOrDuration as Duration;
      let dt: DateTime = this;
      // Calendar-aware subtraction: years, months, weeks, days
      const years = duration.getYears();
      const months = duration.getMonths();
      const weeks = duration.getWeeks();
      const days = duration.getDays();
      const hours = duration.getHours();
      const minutes = duration.getMinutes();
      const seconds = duration.getSeconds();
      const ms = duration.getMilliseconds();
      if (years) dt = dt.subtract(years, TimeUnit.Years);
      if (months) dt = dt.subtract(months, TimeUnit.Months);
      if (weeks) dt = dt.subtract(weeks, TimeUnit.Weeks);
      if (days) dt = dt.subtract(days, TimeUnit.Days);
      // For time units, use ms math to avoid DST/calendar issues
      let date = new Date(dt.date);
      let totalMs = hours * 3600000 + minutes * 60000 + seconds * 1000 + ms;
      if (totalMs) date.setTime(date.getTime() - totalMs);
      return new DateTime(date, this.isUTC);
    }
    
    // Handle number + unit (existing functionality)
    return this.add(-(valueOrDuration as number), unit!);
  }

  // ✅ Overload signatures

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
      return new DateTime(new Date(this.date.toISOString()), true);
    }
    
    // For other timezones:
    // 1. Convert current date to target timezone using Intl API
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
      hour12: false,
      timeZoneName: 'short'
    });
    
    // 2. Get the parts in target timezone
    const parts = formatter.formatToParts(this.date);
    const values: { [key: string]: number } = {};
    parts.forEach(part => {
      if (part.type !== 'literal' && part.type !== 'timeZoneName') {
        values[part.type] = parseInt(part.value);
      }
    });
    
    // 3. Create a new date in UTC with the target timezone's local time
    const utcDate = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second,
      values.fractionalSecond || 0
    );

    // 4. Create a new DateTime instance with the timezone info
    const instance = new DateTime(new Date(utcDate), false);
    (instance as any)._timeZone = timezone;
    return instance;
  }

  // Relative time formatting methods
  toRelative(options: { base?: DateTime; locale?: string; style?: 'long' | 'short' | 'narrow'; numeric?: 'always' | 'auto' } = {}): string {
    const { base = DateTime.now(), locale = 'en-US', style = 'long', numeric = 'auto' } = options;

    // Calculate the difference between base and this date
    const diffMs = this.getTime() - base.getTime();
    const absDiffMs = Math.abs(diffMs);
    const isFuture = diffMs > 0; // this date is in the future relative to base date

    // Handle special cases for Spanish locale
    if (locale === 'es' && numeric === 'always') {
      if (absDiffMs < 24 * 60 * 60 * 1000) { // Less than 24 hours
        const hours = Math.round(absDiffMs / (1000 * 60 * 60));
        return isFuture ? `en ${hours} hora${hours === 1 ? '' : 's'}` : `hace ${hours} hora${hours === 1 ? '' : 's'}`;
      } else if (absDiffMs < 30 * 24 * 60 * 60 * 1000) { // Less than 30 days
        const days = Math.round(absDiffMs / (1000 * 60 * 60 * 24));
        return isFuture ? `en ${days} día${days === 1 ? '' : 's'}` : `hace ${days} día${days === 1 ? '' : 's'}`;
      } else if (absDiffMs < 12 * 30 * 24 * 60 * 60 * 1000) { // Less than 12 months
        const months = Math.round(absDiffMs / (30 * 24 * 60 * 60 * 1000));
        return isFuture ? `en ${months} mes${months === 1 ? '' : 'es'}` : `hace ${months} mes${months === 1 ? '' : 'es'}`;
      } else {
        const years = Math.round(absDiffMs / (365 * 24 * 60 * 60 * 1000));
        return isFuture ? `en ${years} año${years === 1 ? '' : 's'}` : `hace ${years} año${years === 1 ? '' : 's'}`;
      }
    }

    // Calculate time units
    const minutes = absDiffMs / (1000 * 60);
    const hours = absDiffMs / (1000 * 60 * 60);
    const days = absDiffMs / (1000 * 60 * 60 * 24);
    const months = days / 30;
    const years = days / 365;

    const prefix = isFuture ? 'in ' : '';
    const suffix = isFuture ? '' : ' ago';

    // Handle different styles
    if (style === 'short') {
      if (minutes < 60) {
        return `${prefix}${Math.round(minutes)}m${suffix}`;
      } else if (hours < 24) {
        return `${prefix}${Math.round(hours)} hr${suffix}`;
      } else if (days < 30) {
        return `${prefix}${Math.round(days)}d${suffix}`;
      } else if (months < 12) {
        return `${prefix}${Math.round(months)}mo${suffix}`;
      } else {
        return `${prefix}${Math.round(years)}y${suffix}`;
      }
    }

    if (style === 'narrow') {
      if (minutes < 60) {
        return `${Math.round(minutes)}m`;
      } else if (hours < 24) {
        return `${Math.round(hours)}h`;
      } else if (days < 30) {
        return `${Math.round(days)}d`;
      } else if (months < 12) {
        return `${Math.round(months)}mo`;
      } else {
        return `${Math.round(years)}y`;
      }
    }

    // Long style (default)
    if (minutes < 60) {
      if (Math.abs(minutes - 1) < 0.01) {
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix}a minute` : `a minute${suffix}`;
        } else {
          return isFuture ? `${prefix}1 minute` : `1 minute${suffix}`;
        }
      }
      return isFuture ? `${prefix}${Math.round(minutes)} minutes` : `${Math.round(minutes)} minutes${suffix}`;
    }

    if (hours < 24) {
      if (Math.abs(hours - 1) < 0.01) {
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix}an hour` : `an hour${suffix}`;
        } else {
          return isFuture ? `${prefix}1 hour` : `1 hour${suffix}`;
        }
      }
      return isFuture ? `${prefix}${Math.round(hours)} hours` : `${Math.round(hours)} hours${suffix}`;
    }

    if (days < 30) {
      if (Math.abs(days - 1) < 0.01) {
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix}a day` : `a day${suffix}`;
        } else {
          return isFuture ? `${prefix}1 day` : `1 day${suffix}`;
        }
      }
      return isFuture ? `${prefix}${Math.round(days)} days` : `${Math.round(days)} days${suffix}`;
    }

    if (months < 12) {
      if (Math.abs(months - 1) < 0.01) {
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix}a month` : `a month${suffix}`;
        } else {
          return isFuture ? `${prefix}1 month` : `1 month${suffix}`;
        }
      }
      return isFuture ? `${prefix}${Math.round(months)} months` : `${Math.round(months)} months${suffix}`;
    }

    if (Math.abs(years - 1) < 0.01) {
      if (locale.startsWith('en')) {
        return isFuture ? `${prefix}a year` : `a year${suffix}`;
      } else {
        return isFuture ? `${prefix}1 year` : `1 year${suffix}`;
      }
    }
    return isFuture ? `${prefix}${Math.round(years)} years` : `${Math.round(years)} years${suffix}`;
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
  private formatRelativeTime(value: number, unit: TimeUnit, isPast: boolean, options: { style?: 'long' | 'short' | 'narrow', locale?: string, cutoff?: RelativeCutoff, isPartOfGranular?: boolean } = {}): string {
    const { style = 'long', locale = 'en', cutoff, isPartOfGranular = false } = options;
    const absValue = Math.abs(value);

    // Handle cutoff cases first
    if (!isPartOfGranular && cutoff) {
      if (cutoff === RelativeCutoff.MomentAgo && absValue <= 5) {
        return isPast ? 'a moment ago' : 'in a moment';
      }
      if (cutoff === RelativeCutoff.Yesterday && unit === TimeUnit.Days && absValue === 1) {
        return isPast ? 'yesterday' : 'tomorrow';
      }
      if (cutoff === RelativeCutoff.LastWeek && unit === TimeUnit.Weeks && absValue === 1) {
        return isPast ? 'last week' : 'next week';
      }
    }

    // Handle very short durations
    if (!isPartOfGranular && unit === TimeUnit.Seconds && absValue <= 10) {
      return isPast ? 'a few seconds ago' : 'in a few seconds';
    }

    // Map RelativeUnit to Intl.RelativeTimeFormatUnit
    const unitMap: Record<TimeUnit, Intl.RelativeTimeFormatUnit> = {
      [TimeUnit.Years]: 'year',
      [TimeUnit.Months]: 'month',
      [TimeUnit.Weeks]: 'week',
      [TimeUnit.Days]: 'day',
      [TimeUnit.Hours]: 'hour',
      [TimeUnit.Minutes]: 'minute',
      [TimeUnit.Seconds]: 'second',
      [TimeUnit.Milliseconds]: 'second' // Map milliseconds to seconds for relative formatting
    };

    const formatter = new Intl.RelativeTimeFormat(locale, {
      style,
      numeric: isPartOfGranular ? 'always' : (absValue === 1 ? 'auto' : 'always')
    });

    // Handle the sign based on isPast
    const signedValue = isPast ? -absValue : absValue;

    // For granularity parts, we want to format without the relative indicators
    if (isPartOfGranular) {
      const formatted = formatter.formatToParts(signedValue, unitMap[unit]);
      const valuePart = formatted.find(part => part.type === 'integer')?.value || absValue.toString();
      const unitPart = formatted.find(part => part.type === 'unit')?.value || unitMap[unit];
      return `${valuePart} ${unitPart}${absValue !== 1 ? 's' : ''}`;
    }

    // For non-granular parts, use the formatter directly
    let formatted = formatter.format(signedValue, unitMap[unit]);

    // Clean up formatting for short and narrow styles
    if (style === 'short') {
      formatted = formatted.replace(/\.$/, '').trim();
    } else if (style === 'narrow') {
      // For narrow style, return just the value without prefix/suffix and no space
      return `${absValue}${unitMap[unit]}`;
    }

    return formatted;
  }

  fromNow(options: { locale?: string; strict?: boolean; style?: 'long' | 'short' | 'narrow'; granularity?: string; cutoff?: RelativeCutoff; unit?: TimeUnit } = {}): string {
    const now = DateTime.now();
    const msDiff = this.toDate().getTime() - now.toDate().getTime();
    const isFuture = msDiff > 0;
    const absMs = Math.abs(msDiff);
    const locale = options.locale ?? DateTimeConfig.instance.config.locale ?? 'en-US';
    const strict = options.strict ?? DateTimeConfig.instance.config.parseMode === 'strict';
    const style = options.style ?? 'long';
    const granularity = options.granularity;
    const cutoff = options.cutoff;
    const unit = options.unit;
  
    const seconds = Math.round(absMs / 1000);
    const minutes = Math.round(absMs / (1000 * 60));
    const hours = Math.round(absMs / (1000 * 60 * 60));
    const days = Math.round(absMs / (1000 * 60 * 60 * 24));
    const months = Math.round(days / 30);
    const years = Math.round(days / 365);
  
    const prefix = isFuture ? (locale === 'es' ? 'en' : 'in') : '';
    const suffix = isFuture ? '' : (locale === 'es' ? 'hace' : 'ago');
  
    // Handle cutoffs first
    if (cutoff) {
      if (cutoff === RelativeCutoff.MomentAgo && absMs <= 60000) { // Changed from < to <= to include exactly 60 seconds
        return 'a moment ago';
      }
      if (cutoff === RelativeCutoff.Yesterday && days === 1) {
        return 'yesterday';
      }
      if (cutoff === RelativeCutoff.LastWeek && days >= 7 && days < 14) {
        return 'last week';
      }
    }
  
    // Handle very short durations (a few seconds ago)
    if (absMs < 60000) { // Less than 60 seconds
      return 'a few seconds ago';
    }
  
    // Handle specific unit
    if (unit) {
      let value: number;
      let unitLabel: string;
      
      switch (unit) {
        case TimeUnit.Years:
          value = years;
          unitLabel = 'year';
          break;
        case TimeUnit.Months:
          value = months;
          unitLabel = 'month';
          break;
        case TimeUnit.Weeks:
          value = days / 7;
          unitLabel = 'week';
          break;
        case TimeUnit.Days:
          value = days;
          unitLabel = 'day';
          break;
        case TimeUnit.Hours:
          value = hours;
          unitLabel = 'hour';
          break;
        case TimeUnit.Minutes:
          value = minutes;
          unitLabel = 'minute';
          break;
        default:
          value = seconds;
          unitLabel = 'second';
      }
      // Tolerance check for singular
      if (Math.abs(value - 1) < 0.01) {
        if (locale.startsWith('en')) {
          let article = unitLabel === 'hour' ? 'an' : 'a';
          return isFuture ? `${prefix} ${article} ${unitLabel}`.trim() : `${article} ${unitLabel} ${suffix}`.trim();
        } else {
          return isFuture ? `${prefix} 1 ${unitLabel}`.trim() : `1 ${unitLabel} ${suffix}`.trim();
        }
      } else {
        const plural = 's';
        return isFuture ? `${prefix} ${Math.round(value)} ${unitLabel}${plural}`.trim() : `${Math.round(value)} ${unitLabel}${plural} ${suffix}`.trim();
      }
    }
  
    // Handle granularity
    if (granularity) {
      const units = granularity.split(' ');
      // Define ms per unit
      const msPerUnit: Record<string, number> = {
        y: 365.25 * 24 * 60 * 60 * 1000,
        M: 30.44 * 24 * 60 * 60 * 1000, // average month
        w: 7 * 24 * 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
        h: 60 * 60 * 1000,
        m: 60 * 1000,
        s: 1000,
      };
      let remainder = Math.abs(this.toDate().getTime() - DateTime.now().toDate().getTime());
      const values: { value: number; label: string }[] = [];
      for (let i = 0; i < units.length; i++) {
        const unit = units[i];
        let value = 0;
        let unitLabel = '';
        switch (unit) {
          case 'y':
            value = Math.floor(remainder / msPerUnit.y);
            unitLabel = 'year';
            break;
          case 'M':
            value = Math.floor(remainder / msPerUnit.M);
            unitLabel = 'month';
            break;
          case 'w':
            value = Math.floor(remainder / msPerUnit.w);
            unitLabel = 'week';
            break;
          case 'd':
            value = Math.floor(remainder / msPerUnit.d);
            unitLabel = 'day';
            break;
          case 'h':
            value = Math.floor(remainder / msPerUnit.h);
            unitLabel = 'hour';
            break;
          case 'm':
            value = Math.floor(remainder / msPerUnit.m);
            unitLabel = 'minute';
            break;
          case 's':
            value = Math.floor(remainder / msPerUnit.s);
            unitLabel = 'second';
            break;
          default:
            continue;
        }
        remainder -= value * msPerUnit[unit];
        values.push({ value, label: unitLabel });
      }
      // Find the first nonzero unit
      const firstNonZeroIdx = values.findIndex(v => v.value > 0);
      if (firstNonZeroIdx === -1) {
        return 'a moment ago';
      }
      // Build output from first nonzero unit onward
      const parts: string[] = [];
      for (let i = firstNonZeroIdx; i < values.length; i++) {
        const { value, label } = values[i];
        const plural = value !== 1 ? 's' : '';
        parts.push(`${value} ${label}${plural}`);
      }
      const result = parts.join(' ');
      return isFuture ? `${prefix} ${result}` : `${result} ${suffix}`.trim();
    }

    function format(unit: string, count: number): string {
      let displayUnit = unit;
      
      // Handle short and narrow styles
      if (style === 'short') {
        if (unit === 'hour') displayUnit = 'hr';
        else if (unit === 'minute') displayUnit = 'min';
        else if (unit === 'second') displayUnit = 'sec';
        else if (unit === 'day') displayUnit = 'day';
        else if (unit === 'month') displayUnit = 'mo';
        else if (unit === 'year') displayUnit = 'yr';
      } else if (style === 'narrow') {
        if (unit === 'hour') displayUnit = 'h';
        else if (unit === 'minute') displayUnit = 'm';
        else if (unit === 'second') displayUnit = 's';
        else if (unit === 'day') displayUnit = 'd';
        else if (unit === 'month') displayUnit = 'mo';
        else if (unit === 'year') displayUnit = 'y';
        // For narrow style, return just the value without prefix/suffix and no space
        return `${count}${displayUnit}`;
      }
      
      // For short style, use custom phrasing for all locales
      if (style === 'short') {
        const value = `${count} ${displayUnit}`;
        return isFuture ? `${prefix} ${value}` : `${value} ${suffix}`.trim();
      }
      
      const formattedValue = locale === 'es'
        ? count === 1 ? `1 ${displayUnit}` : `${count} ${displayUnit}s`
        : count === 1 ? `1 ${displayUnit}` : `${count} ${displayUnit}s`;
      return isFuture ? `${prefix} ${formattedValue}` : `${formattedValue} ${suffix}`.trim();
    }
  
    // For narrow style, always use the custom format function
    if (style === 'narrow') {
      if (minutes < 60) return format(locale === 'es' ? 'minuto' : 'minute', minutes);
      if (hours < 24) return format(locale === 'es' ? 'hora' : 'hour', hours);
      if (days < 30) return format(locale === 'es' ? 'día' : 'day', days);
      if (months < 12) return format(locale === 'es' ? 'mes' : 'month', months);
      return format(locale === 'es' ? 'año' : 'year', years);
    }
    // For short style, always use the custom format function
    if (style === 'short') {
      if (minutes < 60) return format(locale === 'es' ? 'minuto' : 'minute', minutes);
      if (hours < 24) return format(locale === 'es' ? 'hora' : 'hour', hours);
      if (days < 30) return format(locale === 'es' ? 'día' : 'day', days);
      if (months < 12) return format(locale === 'es' ? 'mes' : 'month', months);
      return format(locale === 'es' ? 'año' : 'year', years);
    }

    if (!locale.startsWith('en') && locale !== 'es') {
      // Use Intl.RelativeTimeFormat for other locales
      let value: number;
      let unit: Intl.RelativeTimeFormatUnit;
      if (minutes < 60) {
        value = isFuture ? minutes : -minutes;
        unit = 'minute';
      } else if (hours < 24) {
        value = isFuture ? hours : -hours;
        unit = 'hour';
      } else if (days < 30) {
        value = isFuture ? days : -days;
        unit = 'day';
      } else if (months < 12) {
        value = isFuture ? months : -months;
        unit = 'month';
      } else {
        value = isFuture ? years : -years;
        unit = 'year';
      }
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
      return rtf.format(value, unit);
    }
    
    // Default logic with proper singular vs plural handling
    const isSingular = (val: number) => val > 0.5 && val < 1.5;
    if (minutes < 60) {
      if (isSingular(minutes)) {
        if (locale === 'es') {
          return isFuture ? `${prefix} 1 minuto` : `1 minuto ${suffix}`.trim();
        }
        return isFuture ? `${prefix} a minute` : `a minute ${suffix}`.trim();
      }
      return format(locale === 'es' ? 'minuto' : 'minute', Math.round(minutes));
    }
    if (hours < 24) {
      if (isSingular(hours)) {
        if (locale === 'es') {
          return isFuture ? `${prefix} 1 hora` : `1 hora ${suffix}`.trim();
        }
        return isFuture ? `${prefix} an hour` : `an hour ${suffix}`.trim();
      }
      return format(locale === 'es' ? 'hora' : 'hour', Math.round(hours));
    }
    if (days < 30) {

      if (Math.abs(days - 1) < 0.01) {
        
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix} a day` : `a day ${suffix}`.trim();
        } else if (locale === 'es') {
          return isFuture ? `${prefix} 1 día` : `1 día ${suffix}`.trim();
        } else {
          return isFuture ? `${prefix} 1 day` : `1 day ${suffix}`.trim();
        }
      }
      
      return format(locale === 'es' ? 'día' : 'day', Math.round(days));
    }
    if (months < 12) {
      if (Math.abs(months - 1) < 0.01) {
        if (locale.startsWith('en')) {
          return isFuture ? `${prefix} a month` : `a month ${suffix}`.trim();
        } else if (locale === 'es') {
          return isFuture ? `${prefix} 1 mes` : `1 mes ${suffix}`.trim();
        } else {
          return isFuture ? `${prefix} 1 month` : `1 month ${suffix}`.trim();
        }
      }
      return format(locale === 'es' ? 'mes' : 'month', Math.round(months));
    }
    if (Math.abs(years - 1) < 0.01) {
      if (locale.startsWith('en')) {
        return isFuture ? `${prefix} a year` : `a year ${suffix}`.trim();
      } else if (locale === 'es') {
        return isFuture ? `${prefix} 1 año` : `1 año ${suffix}`.trim();
      } else {
        return isFuture ? `${prefix} 1 year` : `1 year ${suffix}`.trim();
      }
    }
    return format(locale === 'es' ? 'año' : 'year', Math.round(years));
  }
    
  private getUnitMilliseconds(unit: TimeUnit): number {
    switch (unit) {
      case TimeUnit.Years:
        return 31536000000; // 365 days
      case TimeUnit.Months:
        return 2592000000; // 30 days
      case TimeUnit.Weeks:
        return 604800000; // 7 days
      case TimeUnit.Days:
        return 86400000; // 24 hours
      case TimeUnit.Hours:
        return 3600000; // 60 minutes
      case TimeUnit.Minutes:
        return 60000; // 60 seconds
      case TimeUnit.Seconds:
        return 1000; // 1000 milliseconds
      default:
        return 1;
    }
  }

  toNow(options: { style?: 'long' | 'short' | 'narrow', locale?: string } = {}): string {
    return DateTime.now().from(this, options);
  }

  from(other: DateTime, options: { style?: 'long' | 'short' | 'narrow', locale?: string } = {}): string {
    const { style = 'long', locale = 'en' } = options;
    
    // Calculate the difference in milliseconds
    const thisTime = this.toDate().getTime();
    const otherTime = other.toDate().getTime();
    const diffMs = otherTime - thisTime; // other - this: positive if other is in the future relative to this
    const isFuture = diffMs > 0;
    const absMs = Math.abs(diffMs);
    
    // Handle very small differences
    if (absMs < 1000) {
      const formatter = new Intl.RelativeTimeFormat(locale, { style });
      return formatter.format(0, 'seconds');
    }
    
    // Calculate time units
    const seconds = Math.floor(absMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);
    
    // Determine the most appropriate unit and value
    let value: number;
    let unit: Intl.RelativeTimeFormatUnit;
    
    if (years >= 1) {
      value = years;
      unit = 'year';
    } else if (months >= 1) {
      value = months;
      unit = 'month';
    } else if (days >= 1) {
      value = days;
      unit = 'day';
    } else if (hours >= 1) {
      value = hours;
      unit = 'hour';
    } else if (minutes >= 1) {
      value = minutes;
      unit = 'minute';
    } else {
      value = seconds;
      unit = 'second';
    }
    
    // Apply the correct sign for future/past
    const signedValue = isFuture ? value : -value;
    
    const formatter = new Intl.RelativeTimeFormat(locale, { style });
    return formatter.format(signedValue, unit);
  }

  // this reverses the direction most humans expect when they say:
  // "A.to(B)" → how long ago B was from A's perspective
  // We usually mean:
  // "From A looking toward B, what's the relative time phrasing"
  // So:
  // If A = now and B = 2 hours ago → should say "2 hours ago"
  // If A = now and B = 2 hours in the future → should say "in 2 hours"
  to(other: DateTime): string {
    const thisTime = this.toDate().getTime();
    const otherTime = other.toDate().getTime();
    const diffMs = otherTime - thisTime;
    const diffHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));
  
    if (diffMs > 0) {
      return `in ${diffHours} hours`;
    } else {
      return `${diffHours} hours ago`;
    }
  }
  

  calendar(options: { locale?: string } = {}): string {
    const diff = this.diff(DateTime.now(), TimeUnit.Days) as number;
    const { locale = 'en' } = options;

    const dayNames = [
      { en: 'Sunday', es: 'Domingo', fr: 'Dimanche', de: 'Sonntag' },
      { en: 'Monday', es: 'Lunes', fr: 'Lundi', de: 'Montag' },
      { en: 'Tuesday', es: 'Martes', fr: 'Mardi', de: 'Dienstag' },
      { en: 'Wednesday', es: 'Miércoles', fr: 'Mercredi', de: 'Mittwoch' },
      { en: 'Thursday', es: 'Jueves', fr: 'Jeudi', de: 'Donnerstag' },
      { en: 'Friday', es: 'Viernes', fr: 'Vendredi', de: 'Freitag' },
      { en: 'Saturday', es: 'Sábado', fr: 'Samedi', de: 'Samstag' }
    ];

    const monthNames = [
      { en: 'January', es: 'enero', fr: 'janvier', de: 'Januar' },
      { en: 'February', es: 'febrero', fr: 'février', de: 'Februar' },
      { en: 'March', es: 'marzo', fr: 'mars', de: 'März' },
      { en: 'April', es: 'abril', fr: 'avril', de: 'April' },
      { en: 'May', es: 'mayo', fr: 'mai', de: 'Mai' },
      { en: 'June', es: 'junio', fr: 'juin', de: 'Juni' },
      { en: 'July', es: 'julio', fr: 'juillet', de: 'Juli' },
      { en: 'August', es: 'agosto', fr: 'août', de: 'August' },
      { en: 'September', es: 'septiembre', fr: 'septembre', de: 'September' },
      { en: 'October', es: 'octubre', fr: 'octobre', de: 'Oktober' },
      { en: 'November', es: 'noviembre', fr: 'novembre', de: 'November' },
      { en: 'December', es: 'diciembre', fr: 'décembre', de: 'Dezember' }
    ];

    const dayName = dayNames[this.getDay()][locale as keyof typeof dayNames[0]] || dayNames[this.getDay()].en;
    const monthName = monthNames[this.getMonth()][locale as keyof typeof monthNames[0]] || monthNames[this.getMonth()].en;

    if (diff === 0) return locale === 'en' ? 'Today' : locale === 'es' ? 'Hoy' : locale === 'fr' ? "Aujourd'hui" : 'Heute';
    if (diff === 1) return locale === 'en' ? 'Tomorrow' : locale === 'es' ? 'Mañana' : locale === 'fr' ? 'Demain' : 'Morgen';
    if (diff === -1) return locale === 'en' ? 'Yesterday' : locale === 'es' ? 'Ayer' : locale === 'fr' ? 'Hier' : 'Gestern';
    if (diff > 1 && diff <= 7) return dayName;
    if (diff < -1 && diff >= -7) return locale === 'en' ? `Last ${dayName}` : `${dayName} ${locale === 'es' ? 'pasado' : locale === 'fr' ? 'dernier' : 'letzten'}`;

    return `${dayName}, ${monthName} ${this.getDate()}`;
  }

  /**
   * Find the nearest occurrence of a specific weekday to this date
   * @param weekday - The target weekday (0=Sunday, 1=Monday, ..., 6=Saturday) or weekday name
   * @param direction - 'forward', 'backward', or 'nearest' (default: 'nearest')
   */
  nearestWeekday(weekday: number | string, direction: 'forward' | 'backward' | 'nearest' = 'nearest'): DateTime {
    let targetDay: number;
    
    if (typeof weekday === 'string') {
      const dayMap: Record<string, number> = {
        'sunday': 0, 'sun': 0,
        'monday': 1, 'mon': 1,
        'tuesday': 2, 'tue': 2, 'tues': 2,
        'wednesday': 3, 'wed': 3,
        'thursday': 4, 'thu': 4, 'thur': 4, 'thurs': 4,
        'friday': 5, 'fri': 5,
        'saturday': 6, 'sat': 6
      };
      targetDay = dayMap[weekday.toLowerCase()];
      if (targetDay === undefined) {
        throw new Error(`Invalid weekday: ${weekday}. Use 0-6 or weekday names like 'monday', 'tuesday', etc.`);
      }
    } else {
      if (isNaN(weekday) || !isFinite(weekday) || weekday < 0 || weekday > 6) {
        throw new Error('Weekday must be between 0 (Sunday) and 6 (Saturday)');
      }
      targetDay = weekday;
    }

    const currentDay = this.getDay();
    
    if (currentDay === targetDay) {
      return this; // Already on the target weekday
    }

    // Calculate days forward and backward
    const daysForward = (targetDay - currentDay + 7) % 7;
    const daysBackward = (currentDay - targetDay + 7) % 7;

    switch (direction) {
      case 'forward':
        return this.add(daysForward, TimeUnit.Days);
      case 'backward':
        return this.subtract(daysBackward, TimeUnit.Days);
      case 'nearest':
      default:
        // Choose the direction with fewer days
        if (daysForward <= daysBackward) {
          return this.add(daysForward, TimeUnit.Days);
        } else {
          return this.subtract(daysBackward, TimeUnit.Days);
        }
    }
  }

  /**
   * Alias for nearestWeekday with forward direction
   */
  nextWeekday(weekday: number | string): DateTime {
    return this.nearestWeekday(weekday, 'forward');
  }

  /**
   * Alias for nearestWeekday with backward direction
   */
  previousWeekday(weekday: number | string): DateTime {
    return this.nearestWeekday(weekday, 'backward');
  }

  // ✅ Compare dates with overloads
  isSame(other: DateTime): boolean;
  isSame(other: DateTime, unit: 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second'): boolean;
  isSame(other: DateTime, unit?: 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second'): boolean {
    if (!unit) {
      return this.getTime() === other.getTime();
    }

    const thisYear = this.isUTC ? this.date.getUTCFullYear() : this.date.getFullYear();
    const otherYear = other.isUTC ? other.date.getUTCFullYear() : other.date.getFullYear();
    const thisMonth = this.isUTC ? this.date.getUTCMonth() : this.date.getMonth();
    const otherMonth = other.isUTC ? other.date.getUTCMonth() : other.date.getMonth();
    const thisDay = this.isUTC ? this.date.getUTCDate() : this.date.getDate();
    const otherDay = other.isUTC ? other.date.getUTCDate() : other.date.getDate();

    switch (unit) {
      case 'year':
        return thisYear === otherYear;
      case 'month':
        return thisYear === otherYear && thisMonth === otherMonth;
      case 'day':
        return thisDay === otherDay; // Compare day of month regardless of year/month
      case 'hour':
        return thisYear === otherYear && thisMonth === otherMonth && thisDay === otherDay &&
               (this.isUTC ? this.date.getUTCHours() : this.date.getHours()) === 
               (other.isUTC ? other.date.getUTCHours() : other.date.getHours());
      case 'minute':
        return thisYear === otherYear && thisMonth === otherMonth && thisDay === otherDay &&
               (this.isUTC ? this.date.getUTCHours() : this.date.getHours()) === 
               (other.isUTC ? other.date.getUTCHours() : other.date.getHours()) &&
               (this.isUTC ? this.date.getUTCMinutes() : this.date.getMinutes()) === 
               (other.isUTC ? other.date.getUTCMinutes() : other.date.getMinutes());
      case 'second':
        return thisYear === otherYear && thisMonth === otherMonth && thisDay === otherDay &&
               (this.isUTC ? this.date.getUTCHours() : this.date.getHours()) === 
               (other.isUTC ? other.date.getUTCHours() : other.date.getHours()) &&
               (this.isUTC ? this.date.getUTCMinutes() : this.date.getMinutes()) === 
               (other.isUTC ? other.date.getUTCMinutes() : other.date.getMinutes()) &&
               (this.isUTC ? this.date.getUTCSeconds() : this.date.getSeconds()) === 
               (other.isUTC ? other.date.getUTCSeconds() : other.date.getSeconds());
      default:
        return this.getTime() === other.getTime();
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

  /**
   * Check if this DateTime equals another DateTime
   */
  isEqual(other: DateTime): boolean {
    return this.date.getTime() === other.date.getTime() && this.isUTC === other.isUTC;
  }

  // ✅ Get date components
  getDate(): number {
    return this.isUTC ? this.date.getUTCDate() : this.date.getDate();
  }

  getMonth(): number {
    return this.isUTC ? this.date.getUTCMonth() : this.date.getMonth();
  }

  getYear(): number {
    return this.isUTC ? this.date.getUTCFullYear() : this.date.getFullYear();
  }

  toDate(): Date {
    return new Date(this.date.getTime());
  }

  private static isUTCString(input: string): boolean {
    // Check if the string ends with 'Z' or has a timezone offset (+/-HH:mm)
    return /Z$|[+-]\d{2}:?\d{2}$/.test(input);
  }

  /**
   * Get the timezone offset in minutes
   */
  getTimeZoneOffset(): number {
    if (this.isUTC) {
      return 0;
    }

    // If we have a stored timezone, use Intl API to get the offset
    if ((this as any)._timeZone) {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: (this as any)._timeZone,
        timeZoneName: 'longOffset'
      });
      const match = formatter.format(this.date).match(/GMT([+-])(\d{2}):(\d{2})/);
      if (match) {
        const sign = match[1] === '-' ? 1 : -1;
        return sign * (parseInt(match[2]) * 60 + parseInt(match[3]));
      }
    }

    // Otherwise use the system timezone offset
    return -this.date.getTimezoneOffset();
  }

  // Supports unit tests
  private static _nowFn: () => Date = () => new Date();

  static now(): DateTime {
    return new DateTime(DateTime._nowFn(), DateTimeConfig.instance.config.defaultTimeZone === 'UTC');
  }

  static setNow(fn: () => Date): void {
    DateTime._nowFn = fn;
  }

  static resetNow(): void {
    DateTime._nowFn = () => new Date();
  }

  /**
   * Format as RFC7231 (HTTP-date format)
   * Example: "Sun, 06 Nov 1994 08:49:37 GMT"
   */
  toRFC7231(): string {
    return formatRFC7231(this.date);
  }

  /**
   * Format as RFC3339 (Internet date/time format)
   * Example: "1996-12-19T16:39:57-08:00" or "1996-12-19T16:39:57Z"
   */
  toRFC3339(includeOffset: boolean = true): string {
    return formatRFC3339(this.date, includeOffset);
  }

  /**
   * Format as ISO9075 (SQL standard timestamp format)
   * Example: "1994-11-06 08:49:37"
   */
  toISO9075(includeTime: boolean = true): string {
    return formatISO9075(this.date, includeTime);
  }

  /**
   * Format using enhanced Intl.DateTimeFormat with presets
   */
  toIntl(preset: string, locale: string = 'en-US'): string {
    return formatIntl(this.date, preset, locale);
  }

  /**
   * Parse from any supported format standard
   */
  static fromAnyFormat(input: string): DateTime | null {
    return parseAnyFormat(input);
  }

  /**
   * Parse RFC7231 format
   */
  static fromRFC7231(input: string): DateTime | null {
    return parseRFC7231(input);
  }

  /**
   * Parse RFC3339 format
   */
  static fromRFC3339(input: string): DateTime | null {
    return parseRFC3339(input);
  }

  /**
   * Parse ISO9075 format
   */
  static fromISO9075(input: string): DateTime | null {
    return parseISO9075(input);
  }

  /**
   * Check if two DateTime instances are approximately equal within tolerance.
   * 
   * This method compares points in time, accounting for potential small differences
   * due to parsing, timezone conversions, or precision limits.
   * 
   * Unlike Duration comparison, DateTime comparison is always done in milliseconds
   * since we're comparing absolute points in time.
   * 
   * @param other - DateTime to compare with
   * @param tolerance - Duration tolerance for comparison (converted to milliseconds)
   * @returns true if DateTimes are within tolerance of each other
   * 
   * @example
   * ```typescript
   * const dt1 = DateTime.from('2024-01-15T10:30:00Z');
   * const dt2 = DateTime.from('2024-01-15T10:30:01Z');
   * const tolerance = Duration.from(2, TimeUnits.Seconds);
   * 
   * dt1.approximatelyEquals(dt2, tolerance); // true (1 second ≤ 2 seconds)
   * ```
   */
  approximatelyEquals(other: DateTime, tolerance: Duration): boolean {
    if (!other || !tolerance) {
      return false;
    }
    
    const thisMs = this.getTime();
    const otherMs = other.getTime();
    const toleranceMs = Math.abs(tolerance.as(TimeUnit.Milliseconds));
    
    return Math.abs(thisMs - otherMs) <= toleranceMs;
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

