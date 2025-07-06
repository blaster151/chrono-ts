import { DateTime } from './datetime';
import { TimeUnit } from './types';
import { RecurrenceFilter } from './recurrence';

export interface CronFields {
  second?: CronField;  // Optional seconds field for 6-field format
  minute: CronField;
  hour: CronField;
  dayOfMonth: CronField;
  month: CronField;
  dayOfWeek: CronField;
  year?: CronField;    // Optional year field for 7-field Quartz format
}

export interface CronField {
  type: 'wildcard' | 'specific' | 'range' | 'list' | 'step';
  values: number[];
  step?: number;
}

export interface CronDialect {
  /** Whether to include seconds field (6-field format) */
  includeSeconds?: boolean;
  /** Whether to include year field (7-field Quartz format) */
  includeYear?: boolean;
  /** Whether Sunday is 0 or 7 (or both) */
  sundayAs?: 0 | 7 | 'both';
}

export class CronParser {
  /**
   * Parse a CRON expression with dialect support
   * Standard formats:
   * - 5 fields: "minute hour day month weekday" (traditional)
   * - 6 fields: "second minute hour day month weekday" (with seconds)
   * - 7 fields: "second minute hour day month weekday year" (Quartz format)
   * 
   * Examples:
   * - "0 9 * * 1-5" = 9 AM on weekdays (5-field)
   * - "0 0 9 * * 1-5" = 9 AM on weekdays (6-field with seconds)
   * - "0 0 9 * * 1-5 *" = 9 AM on weekdays any year (7-field Quartz)
   * - "0 9-17 * * *" = At minute 0 past every hour from 9 through 17
   */
  static parse(cronExpression: string, dialect: CronDialect = {}): CronFields {
    const fields = cronExpression.trim().split(/\s+/);
    
    // Determine format based on field count and dialect preferences
    let format: '5field' | '6field' | '7field';
    if (fields.length === 5) {
      format = '5field';
    } else if (fields.length === 6) {
      format = '6field';
    } else if (fields.length === 7) {
      format = '7field';
    } else {
      throw new Error(`Invalid CRON expression: expected 5, 6, or 7 fields, got ${fields.length}. Format: "[second] minute hour day month weekday [year]"`);
    }

    let fieldIndex = 0;
    let result: CronFields;

    switch (format) {
      case '5field':
        result = {
          minute: this.parseField(fields[fieldIndex++], 0, 59),
          hour: this.parseField(fields[fieldIndex++], 0, 23),
          dayOfMonth: this.parseField(fields[fieldIndex++], 1, 31),
          month: this.parseField(fields[fieldIndex++], 1, 12),
          dayOfWeek: this.parseField(fields[fieldIndex++], 0, 6, dialect.sundayAs)
        };
        break;
      case '6field':
        result = {
          second: this.parseField(fields[fieldIndex++], 0, 59),
          minute: this.parseField(fields[fieldIndex++], 0, 59),
          hour: this.parseField(fields[fieldIndex++], 0, 23),
          dayOfMonth: this.parseField(fields[fieldIndex++], 1, 31),
          month: this.parseField(fields[fieldIndex++], 1, 12),
          dayOfWeek: this.parseField(fields[fieldIndex++], 0, 6, dialect.sundayAs)
        };
        break;
      case '7field':
        result = {
          second: this.parseField(fields[fieldIndex++], 0, 59),
          minute: this.parseField(fields[fieldIndex++], 0, 59),
          hour: this.parseField(fields[fieldIndex++], 0, 23),
          dayOfMonth: this.parseField(fields[fieldIndex++], 1, 31),
          month: this.parseField(fields[fieldIndex++], 1, 12),
          dayOfWeek: this.parseField(fields[fieldIndex++], 0, 6, dialect.sundayAs),
          year: this.parseField(fields[fieldIndex++], 1970, 3000)
        };
        break;
    }

    return result;
  }

  private static parseField(field: string, min: number, max: number, sundayAs?: 0 | 7 | 'both'): CronField {
    // Handle wildcard
    if (field === '*') {
      return {
        type: 'wildcard',
        values: this.range(min, max)
      };
    }

    // Handle step values (*/5, 2-10/2, etc.)
    if (field.includes('/')) {
      const [base, stepStr] = field.split('/');
      const step = parseInt(stepStr);
      
      if (isNaN(step) || step <= 0) {
        throw new Error(`Invalid step value: ${stepStr}`);
      }

      let baseValues: number[];
      if (base === '*') {
        baseValues = this.range(min, max);
      } else if (base.includes('-') && !base.startsWith('-')) {
        const [rangeStart, rangeEnd] = base.split('-').map(Number);
        if (isNaN(rangeStart) || isNaN(rangeEnd) || rangeStart < 0 || rangeEnd < 0) {
          throw new Error(`Invalid range in step: ${base}`);
        }
        baseValues = this.range(rangeStart, rangeEnd);
      } else {
        const value = parseInt(base);
        if (isNaN(value) || value < 0) {
          throw new Error(`Invalid base value in step: ${base}`);
        }
        baseValues = [value];
      }

      return {
        type: 'step',
        values: baseValues.filter((_, index) => index % step === 0),
        step
      };
    }

    // Handle ranges (1-5, 10-15, etc.)
    // But not negative numbers like -1
    if (field.includes('-') && !field.startsWith('-')) {
      const [start, end] = field.split('-').map(Number);
      if (isNaN(start) || isNaN(end) || start < 0 || end < 0 || start > end) {
        throw new Error(`Invalid range: ${field}`);
      }
      return {
        type: 'range',
        values: this.range(start, end)
      };
    }

    // Handle lists (1,3,5, etc.)
    if (field.includes(',')) {
      const values = field.split(',').map(val => {
        const trimmed = val.trim();
        const num = parseInt(trimmed);
        if (isNaN(num) || num < 0) {
          throw new Error(`Invalid value in list: ${trimmed}`);
        }
        // Handle Sunday as 7 conversion for day of week
        if (sundayAs === 'both' && num === 7 && min === 0 && max === 6) {
          return 0; // Convert Sunday 7 to 0
        }
        return num;
      });
      return {
        type: 'list',
        values: values
      };
    }

    // Handle specific value
    const value = parseInt(field);
    if (isNaN(value) || value < 0) {
      throw new Error(`Invalid field value: ${field}`);
    }
    
    // Handle Sunday as 7 conversion for day of week
    if (sundayAs === 'both' && value === 7 && min === 0 && max === 6) {
      return {
        type: 'specific',
        values: [0] // Convert Sunday 7 to 0
      };
    }
    
    return {
      type: 'specific',
      values: [value]
    };
  }

  private static range(start: number, end: number): number[] {
    const result: number[] = [];
    for (let i = start; i <= end; i++) {
      result.push(i);
    }
    return result;
  }

  /**
   * Convert CRON fields to a recurrence filter
   */
  static toFilter(cronFields: CronFields): RecurrenceFilter {
    return (date: DateTime) => {
      const nativeDate = date.toDate();
      
      // Check second (if present)
      if (cronFields.second && !this.matchesField(nativeDate.getSeconds(), cronFields.second)) {
        return false;
      }

      // Check minute
      if (!this.matchesField(nativeDate.getMinutes(), cronFields.minute)) {
        return false;
      }

      // Check hour
      if (!this.matchesField(nativeDate.getHours(), cronFields.hour)) {
        return false;
      }

      // Check day of month
      if (!this.matchesField(date.getDate(), cronFields.dayOfMonth)) {
        return false;
      }

      // Check month (CRON months are 1-based, getMonth() is 0-based)
      if (!this.matchesField(date.getMonth() + 1, cronFields.month)) {
        return false;
      }

      // Check day of week
      if (!this.matchesField(date.getDay(), cronFields.dayOfWeek)) {
        return false;
      }

      // Check year (if present)
      if (cronFields.year && !this.matchesField(date.getYear(), cronFields.year)) {
        return false;
      }

      return true;
    };
  }

  private static matchesField(value: number, field: CronField): boolean {
    return field.values.includes(value);
  }

  /**
   * Determine the minimum interval and unit for efficient recurrence generation
   * This helps optimize the base recurrence pattern before applying CRON filters
   */
  static determineBaseInterval(cronFields: CronFields): { interval: number; unit: TimeUnit } {
    // If seconds are specified, use second-based recurrence
    if (cronFields.second && cronFields.second.type !== 'wildcard') {
      if (cronFields.second.type === 'step' && cronFields.second.step) {
        return { interval: cronFields.second.step, unit: TimeUnit.Seconds };
      }
      return { interval: 1, unit: TimeUnit.Seconds };
    }

    // Check for minute patterns first
    if (cronFields.minute.type === 'step' && cronFields.minute.step) {
      return { interval: cronFields.minute.step, unit: TimeUnit.Minutes };
    }

    // If specific minutes AND hours are set, use daily recurrence (specific time each day)
    if (cronFields.minute.type !== 'wildcard' && cronFields.hour.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Days };
    }

    // If only specific minutes are set (hours wildcard), use minute-based recurrence
    if (cronFields.minute.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Minutes };
    }

    // If specific hours are set but minutes are wildcard, use daily patterns
    if (cronFields.hour.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Days };
    }

    // If specific days are set, use daily recurrence
    if (cronFields.dayOfMonth.type !== 'wildcard' || cronFields.dayOfWeek.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Days };
    }

    // If specific months are set, use monthly recurrence
    if (cronFields.month.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Months };
    }

    // If specific years are set, use yearly recurrence
    if (cronFields.year && cronFields.year.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Years };
    }

    // Default to minute-based for patterns like "* * * * *"
    return { interval: 1, unit: TimeUnit.Minutes };
  }
}

/**
 * Utility function to create a recurrence filter from a CRON expression
 */
export function cronToFilter(cronExpression: string): RecurrenceFilter {
  const fields = CronParser.parse(cronExpression);
  return CronParser.toFilter(fields);
}

/**
 * Utility function to get the optimal base recurrence settings for a CRON expression
 */
export function cronToBaseInterval(cronExpression: string): { interval: number; unit: TimeUnit } {
  const fields = CronParser.parse(cronExpression);
  return CronParser.determineBaseInterval(fields);
} 