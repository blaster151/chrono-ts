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

  /**
   * Matches the Nth occurrence of a specific weekday within the month (e.g., 2nd Tuesday)
   */
  public onNthWeekdayOfMonth(n: number, weekday: WeekDay): Recurrence {
    // Basic error handling: if n <= 0 or n > 5, throw an error
    if (n <= 0 || n > 5) {
      throw new Error(`Invalid nth value: ${n}. Must be between 1 and 5.`);
    }

    const day = weekday;

    // Special handling for monthly recurrences: generate nth weekday for each month
    if (this.unit === TimeUnit.Months) {
      const self = this;
      let newRecurrence = new Recurrence(this.startDate, {
        interval: this.interval,
        unit: this.unit,
        maxOccurrences: this.maxOccurrences,
        endDate: this.endDate,
        filters: [...this.filters],
      });
      newRecurrence.get = function(): DateTime[] {
        const results: DateTime[] = [];
        let current = self.startDate.startOf('month');
        let iterationCount = 0;
        const MAX_ITERATIONS = 10000;
        
        while ((!this.maxOccurrences || results.length < this.maxOccurrences) &&
               (!self.endDate || current.isBefore(self.endDate)) &&
               iterationCount < MAX_ITERATIONS) {
          iterationCount++;
          // For each month, find the nth weekday
          const firstOfMonth = current;
          const firstDayOfWeek = firstOfMonth.getDay();
          let daysToAdd = day - firstDayOfWeek;
          if (daysToAdd < 0) {
            daysToAdd += 7;
          }
          daysToAdd += (n - 1) * 7;
          const nthWeekday = firstOfMonth.add(daysToAdd, TimeUnit.Days);
          
          // Only include if it's still in the same month
          if (nthWeekday.getMonth() === firstOfMonth.getMonth()) {
            results.push(nthWeekday);
          }
          // Always advance to the first of the next month
          current = firstOfMonth.add(1, TimeUnit.Months);
        }
        return results;
      };
      // If this.maxOccurrences is set, call .times() to ensure limit is respected
      if (this.maxOccurrences) {
        newRecurrence = newRecurrence.times(this.maxOccurrences);
      }
      return newRecurrence;
    }

    // For other units, use the filter approach
    return this.filter(dt => {
      // First check if the date is the correct weekday
      if (dt.getDay() !== day) {
        return false;
      }
      
      // Calculate which occurrence this is in the month
      const firstOfMonth = dt.startOf('month');
      const firstDayOfWeek = firstOfMonth.getDay();
      
      // Find the first occurrence of this weekday in the month
      let daysToFirst = day - firstDayOfWeek;
      if (daysToFirst < 0) {
        daysToFirst += 7;
      }
      const firstOccurrence = firstOfMonth.add(daysToFirst, TimeUnit.Days);
      
      // Calculate how many weeks from the first occurrence this date is
      const daysDiff = dt.diff(firstOccurrence, TimeUnit.Days) as number;
      const weekDiff = Math.floor(daysDiff / 7);
      const occurrenceNumber = weekDiff + 1;
      
      // Ensure the calculated date is still in the same month
      const calculatedDate = firstOccurrence.add(weekDiff * 7, TimeUnit.Days);
      if (calculatedDate.getMonth() !== dt.getMonth()) {
        return false;
      }
      
      // Check if this is the nth occurrence
      return occurrenceNumber === n;
    });
  }

  /**
   * Filters to the last occurrence of a given weekday each month (e.g., last Friday)
   */
  public onLastWeekdayOfMonth(weekday: WeekDay): Recurrence {
    const day = weekday;

    // Special handling for monthly recurrences: generate last weekday for each month
    if (this.unit === TimeUnit.Months) {
      const self = this;
      let newRecurrence = new Recurrence(this.startDate, {
        interval: this.interval,
        unit: this.unit,
        maxOccurrences: this.maxOccurrences,
        endDate: this.endDate,
        filters: [...this.filters],
      });
      newRecurrence.get = function(): DateTime[] {
        const results: DateTime[] = [];
        let current = self.startDate.startOf('month');
        let iterationCount = 0;
        const MAX_ITERATIONS = 10000;
        
        while ((!this.maxOccurrences || results.length < this.maxOccurrences) &&
               (!self.endDate || current.isBefore(self.endDate)) &&
               iterationCount < MAX_ITERATIONS) {
          iterationCount++;
          // For each month, find the last weekday
          const firstOfMonth = current;
          const lastOfMonth = firstOfMonth.endOf('month');
          
          // Find the last occurrence of the target weekday in this month
          let lastWeekday = lastOfMonth;
          while (lastWeekday.getDay() !== day && lastWeekday.isAfter(firstOfMonth)) {
            lastWeekday = lastWeekday.subtract(1, TimeUnit.Days);
          }
          
          if (lastWeekday.getDay() === day) {
            results.push(lastWeekday);
          }
          
          // Always advance to the first of the next month
          current = firstOfMonth.add(1, TimeUnit.Months);
        }
        return results;
      };
      // If this.maxOccurrences is set, call .times() to ensure limit is respected
      if (this.maxOccurrences) {
        newRecurrence = newRecurrence.times(this.maxOccurrences);
      }
      return newRecurrence;
    }

    // For other units, use the filter approach
    return this.filter(dt => {
      // Check if it matches the given weekday
      if (dt.getDay() !== day) {
        return false;
      }
      
      // If start date is not at the beginning of the month, exclude dates from the start month
      // This ensures we don't include partial months
      if (this.startDate.getDate() > 1 && dt.getMonth() === this.startDate.getMonth() && dt.getYear() === this.startDate.getYear()) {
        return false;
      }
      
      // Check if adding 7 days would move it out of the month
      const nextWeek = dt.add(7, TimeUnit.Days);
      return nextWeek.getMonth() !== dt.getMonth();
    });
  }

  /**
   * Get all recurring dates that match the filters
   * Overloaded to support both get() and get(n) syntax
   */
  public get(): DateTime[];
  public get(maxOccurrences: number): DateTime[];
  public get(maxOccurrences?: number): DateTime[] {
    // If maxOccurrences is provided, temporarily set it and call get()
    if (maxOccurrences !== undefined) {
      const originalMaxOccurrences = this.maxOccurrences;
      this.maxOccurrences = maxOccurrences;
      const result = this.get();
      this.maxOccurrences = originalMaxOccurrences; // Restore original value
      return result;
    }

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

  /**
   * Convert the recurrence pattern to a human-readable string
   * Examples:
   * - "Every day at 9:00 AM"
   * - "Every weekday at 2:30 PM"
   * - "Every 2 weeks on Monday at 10:00 AM"
   * - "Every month on the 15th at 12:00 PM"
   */
  public humanize(): string {
    const parts: string[] = [];
    
    // Start with "Every"
    parts.push("Every");
    
    // Add interval and unit
    if (this.interval === 1) {
      parts.push(this.getUnitName(this.unit, false));
    } else {
      parts.push(`${this.interval} ${this.getUnitName(this.unit, true)}`);
    }
    
    // Add time information
    const timeStr = this.getTimeString();
    if (timeStr) {
      parts.push(`at ${timeStr}`);
    }
    
    // Add filter information
    const filterStr = this.getFilterString();
    if (filterStr) {
      parts.push(filterStr);
    }
    
    return parts.join(" ");
  }

  /**
   * Convert the recurrence pattern to a CRON expression
   * Note: This is a best-effort conversion. Complex filters may not be fully representable in CRON.
   */
  public toCron(): string {
    const cronFields: string[] = [];
    
    // Start with basic pattern based on unit and interval
    switch (this.unit) {
      case TimeUnit.Seconds:
        // 6-field format: second minute hour day month weekday
        cronFields.push(this.interval === 1 ? "*" : `*/${this.interval}`);
        cronFields.push("*"); // minute
        cronFields.push("*"); // hour
        cronFields.push("*"); // day
        cronFields.push("*"); // month
        cronFields.push("*"); // weekday
        break;
        
      case TimeUnit.Minutes:
        // 5-field format: minute hour day month weekday
        cronFields.push(this.interval === 1 ? "*" : `*/${this.interval}`);
        cronFields.push("*"); // hour
        cronFields.push("*"); // day
        cronFields.push("*"); // month
        cronFields.push("*"); // weekday
        break;
        
      case TimeUnit.Hours:
        const startMinute = this.startDate.toDate().getMinutes();
        cronFields.push(startMinute.toString());
        cronFields.push(this.interval === 1 ? "*" : `*/${this.interval}`);
        cronFields.push("*"); // day
        cronFields.push("*"); // month
        cronFields.push("*"); // weekday
        break;
        
      case TimeUnit.Days:
        const startHour = this.startDate.toDate().getHours();
        const startMin = this.startDate.toDate().getMinutes();
        cronFields.push(startMin.toString());
        cronFields.push(startHour.toString());
        cronFields.push(this.interval === 1 ? "*" : `*/${this.interval}`);
        cronFields.push("*"); // month
        cronFields.push("*"); // weekday
        break;
        
      case TimeUnit.Weeks:
        const weekStartHour = this.startDate.toDate().getHours();
        const weekStartMin = this.startDate.toDate().getMinutes();
        const weekday = this.startDate.getDay();
        cronFields.push(weekStartMin.toString());
        cronFields.push(weekStartHour.toString());
        cronFields.push("*"); // day
        cronFields.push("*"); // month
        cronFields.push(weekday.toString());
        break;
        
      case TimeUnit.Months:
        const monthStartHour = this.startDate.toDate().getHours();
        const monthStartMin = this.startDate.toDate().getMinutes();
        const monthDay = this.startDate.getDate();
        cronFields.push(monthStartMin.toString());
        cronFields.push(monthStartHour.toString());
        cronFields.push(monthDay.toString());
        cronFields.push(this.interval === 1 ? "*" : `*/${this.interval}`);
        cronFields.push("*"); // weekday
        break;
        
      case TimeUnit.Years:
        const yearStartHour = this.startDate.toDate().getHours();
        const yearStartMin = this.startDate.toDate().getMinutes();
        const yearDay = this.startDate.getDate();
        const yearMonth = this.startDate.getMonth() + 1; // CRON months are 1-based
        cronFields.push(yearStartMin.toString());
        cronFields.push(yearStartHour.toString());
        cronFields.push(yearDay.toString());
        cronFields.push(yearMonth.toString());
        cronFields.push("*"); // weekday
        break;
        
      default:
        // Default to daily
        cronFields.push(this.startDate.toDate().getMinutes().toString());
        cronFields.push(this.startDate.toDate().getHours().toString());
        cronFields.push("*");
        cronFields.push("*");
        cronFields.push("*");
        break;
    }
    
    return cronFields.join(" ");
  }

  private getUnitName(unit: TimeUnit, plural: boolean): string {
    const names: Record<TimeUnit, { singular: string; plural: string }> = {
      [TimeUnit.Milliseconds]: { singular: "millisecond", plural: "milliseconds" },
      [TimeUnit.Seconds]: { singular: "second", plural: "seconds" },
      [TimeUnit.Minutes]: { singular: "minute", plural: "minutes" },
      [TimeUnit.Hours]: { singular: "hour", plural: "hours" },
      [TimeUnit.Days]: { singular: "day", plural: "days" },
      [TimeUnit.Weeks]: { singular: "week", plural: "weeks" },
      [TimeUnit.Months]: { singular: "month", plural: "months" },
      [TimeUnit.Years]: { singular: "year", plural: "years" }
    };
    const unitName = names[unit];
    return unitName ? (plural ? unitName.plural : unitName.singular) : "day";
  }

  private getTimeString(): string | null {
    // Only include time if we have a specific time component
    if (this.unit === TimeUnit.Days || this.unit === TimeUnit.Weeks || 
        this.unit === TimeUnit.Months || this.unit === TimeUnit.Years) {
      const nativeDate = this.startDate.toDate();
      const hours = nativeDate.getHours();
      const minutes = nativeDate.getMinutes();
      
      // Convert to 12-hour format with AM/PM
      const hour12 = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
      const period = hours < 12 ? 'AM' : 'PM';
      const minuteStr = minutes.toString().padStart(2, '0');
      
      return `${hour12}:${minuteStr} ${period}`;
    }
    return null;
  }

  private getFilterString(): string | null {
    // This is a simplified approach - in practice, you'd need to analyze the filters
    // to determine what they represent (weekdays, business days, etc.)
    if (this.filters.length === 0) {
      return null;
    }
    
    // Try to detect common filter patterns
    // For now, return a generic description
    // In a full implementation, you'd analyze the filter functions
    return "with filters applied";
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
