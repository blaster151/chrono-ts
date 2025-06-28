import { DateTime } from './datetime';
import { Frequency, WeekDay, TimeUnit } from './types';

// Types for recurrence configuration
export type RecurrenceFilter = (date: DateTime) => boolean;
export type RecurrenceUnit = TimeUnit;

export interface RecurrenceOptions {
  interval?: number;
  unit?: RecurrenceUnit;
  maxOccurrences?: number;
  endDate?: DateTime | string;
  filters?: RecurrenceFilter[];
}

// Main Recurrence class that handles the core functionality
export class Recurrence {
  private startDate: DateTime;
  private interval: number;
  private unit: RecurrenceUnit;
  private maxOccurrences?: number;
  private endDate?: DateTime;
  private filters: RecurrenceFilter[] = [];

  constructor(startDate: DateTime, options: RecurrenceOptions = {}) {
    this.startDate = startDate;
    this.interval = options.interval || 1;
    this.unit = options.unit || TimeUnit.Days;
    this.maxOccurrences = options.maxOccurrences;
    this.endDate = options.endDate instanceof DateTime ? options.endDate : 
                  typeof options.endDate === 'string' ? DateTime.from(options.endDate) || undefined : undefined;
  }

  // Basic recurrence methods
  public every(interval: number, unit: RecurrenceUnit = TimeUnit.Days): Recurrence {
    this.interval = interval;
    this.unit = unit;
    return this;
  }

  public times(maxOccurrences: number): Recurrence {
    this.maxOccurrences = maxOccurrences;
    return this;
  }

  public until(endDate: DateTime | string): Recurrence {
    this.endDate = endDate instanceof DateTime ? endDate : 
                  DateTime.from(endDate) || undefined;
    return this;
  }

  public filter(filter: RecurrenceFilter): Recurrence {
    this.filters.push(filter);
    return this;
  }

  /**
   * Filter dates to only include weekdays (Monday through Friday)
   */
  public onWeekdays(): Recurrence {
    return this.filter(date => {
      const day = date.getDay();
      return day >= 1 && day <= 5; // Monday (1) through Friday (5)
    });
  }

  /**
   * Filter dates to only include business days (Monday through Friday)
   */
  public onBusinessDays(): Recurrence {
    return this.onWeekdays();
  }

  /**
   * Filter dates to only include a specific weekday
   */
  public onWeekday(day: string | number): Recurrence {
    const dayMap: { [key: string]: number } = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6
    };

    const targetDay = typeof day === "string" ? dayMap[day.toLowerCase()] : day;
    if (targetDay === undefined || targetDay < 0 || targetDay > 6) {
      throw new Error("Invalid weekday specified");
    }

    // Calculate days to add to reach the target weekday
    const startDay = this.startDate.getDay();
    const daysToAdd = (targetDay - startDay + 7) % 7;
    const newStartDate = this.startDate.add(daysToAdd, TimeUnit.Days);
    const newRecurrence = new Recurrence(newStartDate, {
      interval: this.interval,
      unit: this.unit,
      maxOccurrences: this.maxOccurrences,
      endDate: this.endDate,
      filters: [...this.filters]
    });

    return newRecurrence.filter(date => date.getDay() === targetDay);
  }

  /**
   * Filter dates to only include the first day of each month
   */
  public onFirstOfMonth(): Recurrence {
    return this.filter(date => {
      return date.getDate() === 1;
    });
  }

  /**
   * Filter dates to only include the last day of each month
   */
  public onLastOfMonth(): Recurrence {
    return this.filter(date => {
      const nextDay = date.add(1, TimeUnit.Days);
      return nextDay.getDate() === 1; // If next day is 1st, current day is last
    });
  }

  public onNthWeekdayOfMonth(n: number, weekday: string): Recurrence {
    const dayMap: Record<string, number> = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6
    };
    const day = dayMap[weekday.toLowerCase()];
    if (day === undefined) {
      throw new Error(`Invalid weekday: ${weekday}`);
    }
    return this.filter(dt => {
      const firstOfMonth = dt.startOf('month');
      let count = 0;
      let current = firstOfMonth;
      
      // Iterate through the month to find the nth occurrence
      while (current.getMonth() === dt.getMonth() && current.getYear() === dt.getYear()) {
        if (current.getDay() === day) {
          count++;
          if (count === n) {
            return current.format('YYYY-MM-DD') === dt.format('YYYY-MM-DD');
          }
        }
        current = current.add(1, TimeUnit.Days);
      }
      return false;
    });
  }

  /**
   * Get all recurring dates that match the filters
   */
  public get(): DateTime[] {
    // Early return if end date is before start date
    if (this.endDate && this.startDate.isAfter(this.endDate)) {
      return [];
    }

    const results: DateTime[] = [];
    let current = this.startDate;
    let iterationCount = 0;
    const MAX_ITERATIONS = 10000; // Safety limit to prevent infinite loops

    // Check if start date meets filters
    if (this.filters.every(filter => filter(current))) {
      results.push(current);
    }

    while ((!this.maxOccurrences || results.length < this.maxOccurrences) && 
           (!this.endDate || current.isBefore(this.endDate)) &&
           iterationCount < MAX_ITERATIONS) {
      
      iterationCount++;
      
      // Add interval and normalize to midnight in local timezone
      const nextDate = current.add(this.interval, this.unit).startOf('day');
      
      // Skip if the date hasn't changed (due to timezone conversion)
      if (nextDate.format('YYYY-MM-DD') === current.format('YYYY-MM-DD')) {
        // Force advance by at least one day to prevent infinite loop
        current = current.add(1, TimeUnit.Days);
        continue;
      }
      
      current = nextDate;
      
      // Check if the current date meets all filters
      if (this.filters.every(filter => filter(current))) {
        results.push(current);
      }
    }

    // If we hit the max iterations, log a warning
    if (iterationCount >= MAX_ITERATIONS) {
      console.warn(`Recurrence.get() hit maximum iterations (${MAX_ITERATIONS}). This may indicate an infinite loop.`);
    }

    return results;
  }

  /**
   * Stream recurring dates asynchronously
   */
  public async *asAsyncIterable(delayMs: number = 0, maxOccurrences?: number): AsyncGenerator<DateTime> {
    let current = this.startDate;
    let count = 0;

    // Check if start date is valid
    if (this.endDate && !current.isBefore(this.endDate)) {
      return;
    }

    // Check if start date meets filters
    if (this.filters.every(filter => filter(current))) {
      yield current;
      count++;
    }

    while ((!maxOccurrences || count < maxOccurrences) && 
           (!this.endDate || current.isBefore(this.endDate))) {
      if (delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
      
      current = current.add(this.interval, this.unit);
      
      if (this.filters.every(filter => filter(current))) {
        yield current;
        count++;
      }
    }
  }
}

export function getOccurrences(
  start: DateTime,
  end: DateTime,
  frequency: Frequency,
  interval: number = 1,
  weekStart: WeekDay = WeekDay.Monday
): DateTime[] {
  // Early return if end date is before start date
  if (end.isBefore(start)) {
    return [];
  }

  const occurrences: DateTime[] = [];
  let current = start;

  while (current.isBefore(end)) {
    occurrences.push(current);
    
    // Add interval based on frequency
    switch (frequency) {
      case Frequency.Daily:
        current = current.add(interval, TimeUnit.Days);
        break;
      case Frequency.Weekly:
        current = current.add(interval * 7, TimeUnit.Days);
        break;
      case Frequency.Monthly:
        current = current.add(interval, TimeUnit.Months);
        break;
      case Frequency.Yearly:
        current = current.add(interval, TimeUnit.Years);
        break;
      default:
        throw new Error(`Unsupported frequency: ${frequency}`);
    }
  }

  return occurrences;
}
