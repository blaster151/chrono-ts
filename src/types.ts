import { DateTime } from './datetime';

export enum TimeUnit {
  Milliseconds = 'milliseconds',
  Seconds = 'seconds',
  Minutes = 'minutes',
  Hours = 'hours',
  Days = 'days',
  Weeks = 'weeks',
  Months = 'months',
  Years = 'years'
}

// Legacy alias for backward compatibility - will be removed in future version
export const RelativeUnit = TimeUnit;

export enum RelativeCutoff {
  MomentAgo = 'moment',
  Yesterday = 'yesterday',
  LastWeek = 'lastWeek'
}

export interface FromNowOptions {
  cutoff?: RelativeCutoff;
  unit?: TimeUnit;
  granularity?: string;
  numeric?: 'always' | 'auto';
  locale?: string;
  style?: 'long' | 'short' | 'narrow';
}

export interface RecurrenceRule {
  weekday?: number;
  nthWeekday?: number;
  lastWeekday?: boolean;
  businessDays?: boolean;
  until?: DateTime;
}

export interface RecurrenceOptions {
  interval?: number;
  unit?: TimeUnit;
  maxOccurrences?: number;
  until?: DateTime;
}

export interface TimeZoneOptions {
  timeZone?: string;
  locale?: string;
}

export interface TimeZoneInfo {
  name: string;
  offset: number;
  isDST: boolean;
}

export enum Frequency {
  Daily = 'daily',
  Weekly = 'weekly',
  Monthly = 'monthly',
  Yearly = 'yearly'
}

export enum WeekDay {
  Sunday = 0,
  Monday = 1,
  Tuesday = 2,
  Wednesday = 3,
  Thursday = 4,
  Friday = 5,
  Saturday = 6
}

export enum TimeZone {
  UTC = 'UTC',
  AmericaNewYork = 'America/New_York',
  AmericaLosAngeles = 'America/Los_Angeles',
  AmericaStJohns = 'America/St_Johns', // Newfoundland Time (UTC-3:30)
  EuropeAmsterdam = 'Europe/Amsterdam',
  EuropeLondon = 'Europe/London',
  AsiaTokyo = 'Asia/Tokyo',
  AustraliaSydney = 'Australia/Sydney',
  // Add more as needed
}

/**
 * Error thrown when parsing fails.
 * Provides detailed context about what went wrong and where.
 */
export class ParseError extends Error {
  public readonly name = 'ParseError';
  
  constructor(
    public readonly input: string,
    public readonly reason: string,
    public readonly position?: number,
    public readonly parseType?: 'duration' | 'datetime' | 'cron' | 'sql'
  ) {
    super(ParseError.formatMessage(input, reason, position, parseType));
    
    // Maintain proper stack trace for where our error was thrown (V8 only)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ParseError);
    }
  }
  
  private static formatMessage(
    input: string, 
    reason: string, 
    position?: number, 
    parseType?: string
  ): string {
    let message = `Failed to parse ${parseType || 'input'}: "${input}"`;
    
    if (position !== undefined) {
      message += ` at position ${position}`;
    }
    
    message += `. ${reason}`;
    
    return message;
  }
  
  /**
   * Create a ParseError for invalid format
   */
  static invalidFormat(input: string, parseType?: string, expectedFormat?: string): ParseError {
    let reason = 'Invalid format';
    if (expectedFormat) {
      reason += `. Expected: ${expectedFormat}`;
    }
    return new ParseError(input, reason, undefined, parseType as any);
  }
  
  /**
   * Create a ParseError for out of range values
   */
  static outOfRange(input: string, field: string, value: string | number, min?: number, max?: number): ParseError {
    let reason = `${field} value "${value}" is out of range`;
    if (min !== undefined && max !== undefined) {
      reason += ` (expected ${min}-${max})`;
    }
    return new ParseError(input, reason, undefined, 'datetime');
  }
  
     /**
    * Create a ParseError for unsupported units
    */
   static unsupportedUnit(input: string, unit: string, supportedUnits?: string[]): ParseError {
     let reason = `Unsupported unit: "${unit}"`;
     if (supportedUnits) {
       reason += `. Supported units: ${supportedUnits.join(', ')}`;
     }
     return new ParseError(input, reason, undefined, 'duration');
   }
 }

/**
 * Error thrown when attempting to compare durations with incompatible unit types.
 * Prevents silent coercion between calendar and fixed units.
 */
export class MixedUnitComparisonError extends Error {
  public readonly name = 'MixedUnitComparisonError';
  
  constructor(
    message: string,
    public readonly suggestion?: string
  ) {
    super(message);
    
    // Maintain proper stack trace for where our error was thrown (V8 only)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, MixedUnitComparisonError);
    }
  }
  
  /**
   * Create error for calendar vs fixed unit comparison
   */
  static calendarVsFixed(operation: string): MixedUnitComparisonError {
    return new MixedUnitComparisonError(
      `Cannot ${operation} calendar units (years, months) with fixed units (days, hours, etc.) directly.`,
      'Use .asApproximate() for explicit conversion or .approximatelyEqualsForced() to acknowledge precision loss.'
    );
  }
  
  /**
   * Create error for calendar unit tolerance
   */
  static calendarTolerance(): MixedUnitComparisonError {
    return new MixedUnitComparisonError(
      'Tolerance must be a fixed unit (Days, Hours, Minutes, etc.) for predictable comparison.',
      'Use Duration.from(value, TimeUnits.Days) or similar fixed units for tolerance.'
    );
  }
} 