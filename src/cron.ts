import { DateTime } from './datetime';
import { TimeUnit } from './types';
import { RecurrenceFilter } from './recurrence';

export interface CronFields {
  minute: CronField;
  hour: CronField;
  dayOfMonth: CronField;
  month: CronField;
  dayOfWeek: CronField;
}

export interface CronField {
  type: 'wildcard' | 'specific' | 'range' | 'list' | 'step';
  values: number[];
  step?: number;
}

export class CronParser {
  /**
   * Parse a standard CRON expression (5 fields: minute hour day month weekday)
   * Examples:
   * - "0 9 * * 1-5" = 9 AM on weekdays
   * - "0 0 1 * *" = Midnight on the 1st of every month
   * - "0,15,30,45 * * * *" = Every 15 minutes
   */
  static parse(cronExpression: string): CronFields {
    const fields = cronExpression.trim().split(/\s+/);
    
    if (fields.length !== 5) {
      throw new Error(`Invalid CRON expression: expected 5 fields, got ${fields.length}. Format: "minute hour day month weekday"`);
    }

    return {
      minute: this.parseField(fields[0], 0, 59),
      hour: this.parseField(fields[1], 0, 23),
      dayOfMonth: this.parseField(fields[2], 1, 31),
      month: this.parseField(fields[3], 1, 12),
      dayOfWeek: this.parseField(fields[4], 0, 6) // 0 = Sunday, 6 = Saturday
    };
  }

  private static parseField(field: string, min: number, max: number): CronField {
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
      } else if (base.includes('-')) {
        const [rangeStart, rangeEnd] = base.split('-').map(Number);
        if (isNaN(rangeStart) || isNaN(rangeEnd)) {
          throw new Error(`Invalid range in step: ${base}`);
        }
        baseValues = this.range(rangeStart, rangeEnd);
      } else {
        const value = parseInt(base);
        if (isNaN(value)) {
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
    if (field.includes('-')) {
      const [start, end] = field.split('-').map(Number);
      if (isNaN(start) || isNaN(end) || start > end) {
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
        const num = parseInt(val.trim());
        if (isNaN(num)) {
          throw new Error(`Invalid value in list: ${val}`);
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
    if (isNaN(value)) {
      throw new Error(`Invalid field value: ${field}`);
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
    // If specific minutes/hours are set, use minute-based recurrence
    if (cronFields.minute.type !== 'wildcard' || cronFields.hour.type !== 'wildcard') {
      // Find the minimum minute interval
      if (cronFields.minute.type === 'step' && cronFields.minute.step) {
        return { interval: cronFields.minute.step, unit: TimeUnit.Minutes };
      }
      if (cronFields.minute.values.length === 1 && cronFields.hour.type !== 'wildcard') {
        return { interval: 1, unit: TimeUnit.Days }; // Daily at specific time
      }
      return { interval: 1, unit: TimeUnit.Minutes };
    }

    // If specific days are set, use daily recurrence
    if (cronFields.dayOfMonth.type !== 'wildcard' || cronFields.dayOfWeek.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Days };
    }

    // If specific months are set, use monthly recurrence
    if (cronFields.month.type !== 'wildcard') {
      return { interval: 1, unit: TimeUnit.Months };
    }

    // Default to daily
    return { interval: 1, unit: TimeUnit.Days };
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