import { TimeUnit } from './types';

export class Duration {
  private milliseconds: number;

  private constructor(milliseconds: number) {
    this.milliseconds = milliseconds;
  }

  static from(value: number, unit: TimeUnit): Duration {
    let ms = value;
    switch (unit) {
      case TimeUnit.Years:
        // Use 365.2425 days per year (Gregorian calendar average)
        ms *= 365.2425 * 24 * 60 * 60 * 1000;
        break;
      case TimeUnit.Months:
        // Use average of 30.436875 days per month (365.2425/12)
        ms *= 30.436875 * 24 * 60 * 60 * 1000;
        break;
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
    return this.milliseconds;
  }

  getSeconds(): number {
    return Math.floor(this.as(TimeUnit.Seconds));
  }

  getMinutes(): number {
    return Math.floor(this.as(TimeUnit.Minutes));
  }

  getHours(): number {
    return Math.floor(this.as(TimeUnit.Hours));
  }

  getDays(): number {
    return Math.floor(this.as(TimeUnit.Days));
  }

  getWeeks(): number {
    return Math.floor(this.as(TimeUnit.Weeks));
  }

  getMonths(): number {
    return Math.floor(this.as(TimeUnit.Months));
  }

  getYears(): number {
    return Math.floor(this.as(TimeUnit.Years));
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
      case TimeUnit.Months: return this.milliseconds / (1000 * 60 * 60 * 24 * 30.44);
      case TimeUnit.Years: return this.milliseconds / (1000 * 60 * 60 * 24 * 365.25);
    }
  }

  // ✅ Add two durations together
  add(other: Duration): Duration {
    return new Duration(this.milliseconds + other.milliseconds);
  }

  // ✅ Subtract durations
  subtract(other: Duration): Duration {
    return new Duration(this.milliseconds - other.milliseconds);
  }

  // ✅ Parse a string like "3h 15m" into a Duration object
  static parse(input: string): Duration | null {
    if (!input) return null;

    const regex = /(-?\d+)\s*(ms|s|sec|seconds?|m|min|minutes?|h|hr|hours?|d|day|days?|w|week|weeks?|mo|month|months?|y|yr|years?)/gi;
    let totalMs = 0;

    for (const match of input.matchAll(regex)) {
      const value = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();

      switch (unit) {
        case "ms": case "millisecond": case "milliseconds": totalMs += value; break;
        case "s": case "sec": case "second": case "seconds": totalMs += value * 1000; break;
        case "m": case "min": case "minute": case "minutes": totalMs += value * 1000 * 60; break;
        case "h": case "hr": case "hour": case "hours": totalMs += value * 1000 * 60 * 60; break;
        case "d": case "day": case "days": totalMs += value * 1000 * 60 * 60 * 24; break;
        case "w": case "week": case "weeks": totalMs += value * 1000 * 60 * 60 * 24 * 7; break;
        case "mo": case "month": case "months": totalMs += value * 1000 * 60 * 60 * 24 * 30.44; break;
        case "y": case "yr": case "year": case "years": totalMs += value * 1000 * 60 * 60 * 24 * 365.25; break;
      }
    }

    return totalMs ? new Duration(totalMs) : null;
  }
}
