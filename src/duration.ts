import { TimeUnit } from './types';

export class Duration {
  private readonly milliseconds: number;

  private constructor(milliseconds: number) {
    this.milliseconds = milliseconds;
  }

  static from(value: number, unit: TimeUnit): Duration {
    switch (unit) {
      case TimeUnit.Milliseconds: return new Duration(value);
      case TimeUnit.Seconds: return new Duration(value * 1000);
      case TimeUnit.Minutes: return new Duration(value * 1000 * 60);
      case TimeUnit.Hours: return new Duration(value * 1000 * 60 * 60);
      case TimeUnit.Days: return new Duration(value * 1000 * 60 * 60 * 24);
      case TimeUnit.Weeks: return new Duration(value * 1000 * 60 * 60 * 24 * 7);
      case TimeUnit.Months: return new Duration(value * 1000 * 60 * 60 * 24 * 30.44); // Approximate
      case TimeUnit.Years: return new Duration(value * 1000 * 60 * 60 * 24 * 365.25);
    }
  }

  // Format duration for human-readable output
  format(): string {
    let totalSeconds = Math.abs(this.as(TimeUnit.Seconds)); // Ensure positive for breakdown
    const isNegative = this.milliseconds < 0;

    const parts: string[] = [];
    const addPart = (value: number, unit: string) => {
      if (value > 0) parts.push(`${value} ${unit}${value !== 1 ? "s" : ""}`);
    };

    const years = Math.floor(totalSeconds / (60 * 60 * 24 * 365.25));
    totalSeconds %= 60 * 60 * 24 * 365.25;

    const months = Math.floor(totalSeconds / (60 * 60 * 24 * 30.44));
    totalSeconds %= 60 * 60 * 24 * 30.44;

    const weeks = Math.floor(totalSeconds / (60 * 60 * 24 * 7));
    totalSeconds %= 60 * 60 * 24 * 7;

    const days = Math.floor(totalSeconds / (60 * 60 * 24));
    totalSeconds %= 60 * 60 * 24;

    const hours = Math.floor(totalSeconds / (60 * 60));
    totalSeconds %= 60 * 60;

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);

    addPart(years, "year");
    addPart(months, "month");
    addPart(weeks, "week");
    addPart(days, "day");
    addPart(hours, "hour");
    addPart(minutes, "minute");
    addPart(seconds, "second");

    return (isNegative ? "-" : "") + (parts.length > 0 ? parts.join(" ") : "0 seconds");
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
