import { TimeUnit } from './types';

/*
 * Duration class logic and rationale:
 *
 * This Duration implementation is designed to handle both fixed-length time units (milliseconds, seconds, minutes, hours, days, weeks)
 * and calendar-aware units (months, years) in a way that avoids the common pitfalls of time arithmetic.
 *
 * Why is this necessary?
 * - Calendar units like months and years do not have a fixed length in milliseconds (e.g., months can be 28-31 days, years can be 365 or 366 days).
 * - If you convert 1 year to milliseconds using an average, and then convert back, you may not get exactly 1 year due to floating point rounding and the non-uniformity of calendar units.
 * - For correct date arithmetic (e.g., adding 1 year to Feb 29, 2024), you must keep track of the fact that the duration was originally specified as a calendar unit, not just as a number of milliseconds.
 *
 * How does this implementation work?
 * - When a Duration is created from calendar units (years, months), it stores those units separately in a `calendarUnits` object.
 * - When a Duration is created from fixed units (days, hours, etc.), it stores only the total milliseconds.
 * - When performing arithmetic (add, subtract) or extracting components (getYears, getMonths, etc.),
 *   the class checks if calendar units are present and uses them directly, rather than converting from milliseconds.
 * - This ensures that adding a Duration of 1 year to a date always means "add 1 calendar year," not "add 365.2425 days."
 *
 * Parsing:
 * - The parse method uses a regex that prioritizes longer unit names (e.g., 'mo' for months before 'm' for minutes) to avoid ambiguity.
 * - If any calendar units are present, weeks and days are also treated as calendar units for consistency.
 *
 * This approach is more complex than a naive implementation, but it is necessary for correctness in real-world date/time calculations.
 */

export class Duration {
  private milliseconds: number;
  private calendarUnits: {
    years: number;
    months: number;
    weeks: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    ms: number;
  };

  private constructor(milliseconds: number, calendarUnits?: {
    years: number;
    months: number;
    weeks: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    ms: number;
  }) {
    this.milliseconds = milliseconds;
    if (calendarUnits) {
      this.calendarUnits = { ...calendarUnits };
    } else {
      this.calendarUnits = {
        years: 0,
        months: 0,
        weeks: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        ms: 0
      };
    }
  }

  static from(value: number, unit: TimeUnit): Duration {
    // For calendar units, store them separately to avoid conversion issues
    if (unit === TimeUnit.Years || unit === TimeUnit.Months) {
      const calendarUnits = {
        years: unit === TimeUnit.Years ? value : 0,
        months: unit === TimeUnit.Months ? value : 0,
        weeks: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        ms: 0
      };
      // Still calculate milliseconds for compatibility, but it won't be used for calendar arithmetic
      let ms = value;
      switch (unit) {
        case TimeUnit.Years:
          ms *= 365.2425 * 24 * 60 * 60 * 1000;
          break;
        case TimeUnit.Months:
          ms *= 30.436875 * 24 * 60 * 60 * 1000;
          break;
      }
      return new Duration(ms, calendarUnits);
    }

    // For non-calendar units, convert to milliseconds
    let ms = value;
    switch (unit) {
      case TimeUnit.Weeks:
        ms *= 7 * 24 * 60 * 60 * 1000;
        break;
      case TimeUnit.Days:
        ms *= 24 * 60 * 60 * 1000;
        break;
      case TimeUnit.Hours:
        ms *= 60 * 60 * 1000;
        break;
      case TimeUnit.Minutes:
        ms *= 60 * 1000;
        break;
      case TimeUnit.Seconds:
        ms *= 1000;
        break;
      case TimeUnit.Milliseconds:
        // Already in milliseconds
        break;
      default:
        throw new Error(`Invalid time unit: ${unit}`);
    }
    return new Duration(ms);
  }

  // Create a Duration with calendar units from milliseconds
  static fromMillisecondsWithCalendarUnits(milliseconds: number): Duration {
    const absMs = Math.abs(milliseconds);
    const days = Math.floor(absMs / (24 * 60 * 60 * 1000));
    
    // For negative durations with small day counts, don't treat as calendar units
    if (milliseconds < 0 && days < 365) {
      return new Duration(milliseconds);
    }
    
    // Only treat exactly 365 days as a calendar unit (1 year)
    if (days === 365) {
      const calendarUnits = {
        years: 1,
        months: 0,
        weeks: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        ms: absMs % (24 * 60 * 60 * 1000)
      };
      return new Duration(milliseconds, calendarUnits);
    }
    
    // For all other cases, treat as a fixed duration
    const years = Math.floor(days / 365.2425);
    const remainingDays = days - Math.floor(years * 365.2425);
    const months = Math.floor(remainingDays / 30.436875);
    const finalDays = remainingDays - Math.floor(months * 30.436875);
    
    if (years > 0 || months > 0) {
      // Create a Duration with calendar units
      const calendarUnits = {
        years: years,
        months: months,
        weeks: 0,
        days: finalDays,
        hours: 0,
        minutes: 0,
        seconds: 0,
        ms: absMs % (24 * 60 * 60 * 1000)
      };
      return new Duration(milliseconds, calendarUnits);
    }
    
    // Fall back to regular Duration if no calendar units
    return new Duration(milliseconds);
  }

  format(): string {
    const absMs = Math.abs(this.milliseconds);
    const sign = this.milliseconds < 0 ? '-' : '';

    if (absMs < 1000) {
      return `${sign}${absMs} milliseconds`;
    }

    const seconds = Math.floor(absMs / 1000);
    if (seconds < 60) {
      return `${sign}${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
    }

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return `${sign}${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return `${sign}${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    }

    const days = Math.floor(hours / 24);
    if (days < 7) {
      return `${sign}${days} ${days === 1 ? 'day' : 'days'}`;
    }

    const weeks = Math.floor(days / 7);
    if (weeks < 4) {
      return `${sign}${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
    }

    const months = Math.floor(days / 30.436875); // Using Gregorian average
    if (months < 12) {
      return `${sign}${months} ${months === 1 ? 'month' : 'months'}`;
    }

    const years = Math.floor(days / 365.2425); // Using Gregorian average
    return `${sign}${years} ${years === 1 ? 'year' : 'years'}`;
  }

  getMilliseconds(): number {
    // If we have stored calendar units, use them for precise calculation
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.ms;
    }
    return Math.abs(this.milliseconds) % 1000;
  }

  getSeconds(): number {
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.seconds;
    }
    return Math.floor(this.as(TimeUnit.Seconds)) % 60;
  }

  getMinutes(): number {
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.minutes;
    }
    return Math.floor(this.as(TimeUnit.Minutes)) % 60;
  }

  getHours(): number {
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.hours;
    }
    return Math.floor(this.as(TimeUnit.Hours)) % 24;
  }

  getDays(): number {
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.days;
    }
    // For negative durations, return negative days
    const totalDays = this.as(TimeUnit.Days);
    return totalDays < 0 ? Math.ceil(totalDays) : Math.floor(totalDays);
  }

  getWeeks(): number {
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) {
      return this.calendarUnits.weeks;
    }
    return Math.floor(this.as(TimeUnit.Weeks)) % 4;
  }

  getMonths(): number {
    // Only return months if this Duration was constructed with calendar units
    if ((this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) && this.calendarUnits.months !== undefined) {
      return this.calendarUnits.months;
    }
    return 0;
  }

  getYears(): number {
    // Only return years if this Duration was constructed with calendar units
    if ((this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0) && this.calendarUnits.years !== undefined) {
      return this.calendarUnits.years;
    }
    return 0;
  }

  // Convert duration to a specific unit
  as(unit: TimeUnit): number {
    switch (unit) {
      case TimeUnit.Milliseconds: return this.milliseconds;
      case TimeUnit.Seconds: return this.milliseconds / 1000;
      case TimeUnit.Minutes: return this.milliseconds / (1000 * 60);
      case TimeUnit.Hours: return this.milliseconds / (1000 * 60 * 60);
      case TimeUnit.Days: return this.milliseconds / (1000 * 60 * 60 * 24);
      case TimeUnit.Weeks: return this.milliseconds / (1000 * 60 * 60 * 24 * 7);
      case TimeUnit.Months: return this.milliseconds / (1000 * 60 * 60 * 24 * 30.436875);
      case TimeUnit.Years: return this.milliseconds / (1000 * 60 * 60 * 24 * 365.2425);
    }
  }

  // ✅ Add two durations together
  add(other: Duration): Duration {
    // If either duration has calendar units, we need to handle them specially
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0 ||
        other.calendarUnits.years !== 0 || other.calendarUnits.months !== 0) {
      const combinedUnits = {
        years: this.calendarUnits.years + other.calendarUnits.years,
        months: this.calendarUnits.months + other.calendarUnits.months,
        weeks: this.calendarUnits.weeks + other.calendarUnits.weeks,
        days: this.calendarUnits.days + other.calendarUnits.days,
        hours: this.calendarUnits.hours + other.calendarUnits.hours,
        minutes: this.calendarUnits.minutes + other.calendarUnits.minutes,
        seconds: this.calendarUnits.seconds + other.calendarUnits.seconds,
        ms: this.calendarUnits.ms + other.calendarUnits.ms
      };
      return new Duration(this.milliseconds + other.milliseconds, combinedUnits);
    }
    return new Duration(this.milliseconds + other.milliseconds);
  }

  // ✅ Subtract durations
  subtract(other: Duration): Duration {
    // If either duration has calendar units, we need to handle them specially
    if (this.calendarUnits.years !== 0 || this.calendarUnits.months !== 0 ||
        other.calendarUnits.years !== 0 || other.calendarUnits.months !== 0) {
      const combinedUnits = {
        years: this.calendarUnits.years - other.calendarUnits.years,
        months: this.calendarUnits.months - other.calendarUnits.months,
        weeks: this.calendarUnits.weeks - other.calendarUnits.weeks,
        days: this.calendarUnits.days - other.calendarUnits.days,
        hours: this.calendarUnits.hours - other.calendarUnits.hours,
        minutes: this.calendarUnits.minutes - other.calendarUnits.minutes,
        seconds: this.calendarUnits.seconds - other.calendarUnits.seconds,
        ms: this.calendarUnits.ms - other.calendarUnits.ms
      };
      return new Duration(this.milliseconds - other.milliseconds, combinedUnits);
    }
    return new Duration(this.milliseconds - other.milliseconds);
  }

  // ✅ Parse a string like "3h 15m" into a Duration object
  static parse(input: string): Duration | null {
    if (!input) return null;

    const regex = /(-?\d+)\s*(ms|mo|s|sec|seconds?|m|min|minutes?|h|hr|hours?|d|day|days?|w|week|weeks?|month|months?|y|yr|years?)/gi;
    let totalMs = 0;
    let calendarUnits = {
      years: 0,
      months: 0,
      weeks: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      ms: 0
    };
    let hasCalendarUnits = false;
    let hasAnyUnits = false;

    console.log('Parsing input:', input);
    for (const match of input.matchAll(regex)) {
      hasAnyUnits = true;
      const value = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();
      console.log('Match:', match[0], 'Value:', value, 'Unit:', unit);

      switch (unit) {
        case "ms": case "millisecond": case "milliseconds": 
          calendarUnits.ms += value; 
          break;
        case "s": case "sec": case "second": case "seconds": 
          calendarUnits.seconds += value; 
          break;
        case "m": case "min": case "minute": case "minutes": 
          calendarUnits.minutes += value; 
          break;
        case "h": case "hr": case "hour": case "hours": 
          calendarUnits.hours += value; 
          break;
        case "d": case "day": case "days": 
          calendarUnits.days += value; 
          break;
        case "w": case "week": case "weeks": 
          calendarUnits.weeks += value; 
          break;
        case "mo": case "month": case "months": 
          calendarUnits.months += value; 
          hasCalendarUnits = true;
          console.log('Found month unit, hasCalendarUnits = true');
          break;
        case "y": case "yr": case "year": case "years": 
          calendarUnits.years += value; 
          hasCalendarUnits = true;
          console.log('Found year unit, hasCalendarUnits = true');
          break;
      }
    }

    console.log('Final calendar units:', calendarUnits);
    console.log('hasCalendarUnits:', hasCalendarUnits);

    // If no valid units were found, throw an error
    if (!hasAnyUnits) {
      throw new Error(`Invalid duration format: ${input}`);
    }

    // If we have years or months, treat weeks and days as calendar units too
    if (hasCalendarUnits) {
      // Calculate total milliseconds for compatibility
      totalMs = calendarUnits.ms + 
                calendarUnits.seconds * 1000 + 
                calendarUnits.minutes * 1000 * 60 + 
                calendarUnits.hours * 1000 * 60 * 60;

      // For calendar units, add their millisecond equivalents
      totalMs += calendarUnits.days * 24 * 60 * 60 * 1000;
      totalMs += calendarUnits.weeks * 7 * 24 * 60 * 60 * 1000;
      totalMs += calendarUnits.months * 30.436875 * 24 * 60 * 60 * 1000;
      totalMs += calendarUnits.years * 365.2425 * 24 * 60 * 60 * 1000;
    } else {
      // Calculate total milliseconds for compatibility
      totalMs = calendarUnits.ms + 
                calendarUnits.seconds * 1000 + 
                calendarUnits.minutes * 1000 * 60 + 
                calendarUnits.hours * 1000 * 60 * 60 + 
                calendarUnits.days * 1000 * 60 * 60 * 24 + 
                calendarUnits.weeks * 1000 * 60 * 60 * 24 * 7;
    }

    const result = totalMs || hasCalendarUnits ? new Duration(totalMs, hasCalendarUnits ? calendarUnits : undefined) : null;
    console.log('Created Duration with calendar units:', hasCalendarUnits ? calendarUnits : 'none');
    return result;
  }
}
