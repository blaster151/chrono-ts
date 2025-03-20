import { Recurrence } from "./recurrence";

export enum TimeUnit {
  Milliseconds = "milliseconds",
  Seconds = "seconds",
  Minutes = "minutes",
  Hours = "hours",
  Days = "days",
  Weeks = "weeks",
  Months = "months",
  Years = "years",
}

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

  // ✅ Improved format() for human-readable output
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

  // ✅ Convert duration to a specific unit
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
}

export class DateTime {
  private readonly date: Date;

  private constructor(date: Date) {
    this.date = new Date(date.getTime()); // Ensuring immutability
  }

  // ✅ Get current date/time
  static now(): DateTime {
    return new DateTime(new Date());
  }

  // ✅ Create a DateTime instance from a date string, timestamp, or Date object
  static from(input: string | number | Date): DateTime {
    if (typeof input === "number") {
      // Handle timestamp (assumed to be UTC milliseconds)
      const date = new Date(0);
      date.setUTCMilliseconds(input);
      return new DateTime(date);
    }
    if (input instanceof Date) {
      // Create a new Date to avoid modifying the input
      const date = new Date(input.getTime());
      return new DateTime(date);
    }
    if (typeof input === "string") {
      // Handle ISO string
      const date = new Date(input);
      if (isNaN(date.getTime())) {
        throw new Error("Invalid date string");
      }
      return new DateTime(date);
    }
    throw new Error("Invalid input type");
  }

  // ✅ Implementing parse() to handle flexible input formats
  static parse(input: string, strict: boolean = false): DateTime | null {
    if (!input) return null;
    input = input.trim().toLowerCase();

    // ✅ Relative Dates
    const now = new Date();
    if (input === "yesterday") return new DateTime(new Date(now.setDate(now.getDate() - 1)));
    if (input === "tomorrow") return new DateTime(new Date(now.setDate(now.getDate() + 1)));
    if (input === "next week") return new DateTime(new Date(now.setDate(now.getDate() + 7)));
    if (input === "last week") return new DateTime(new Date(now.setDate(now.getDate() - 7)));

    // ✅ Predefined Formats (Strict Mode)
    if (strict) {
      const knownFormats = [
        /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
        /^\d{2}\/\d{2}\/\d{4}$/, // MM/DD/YYYY
        /^\d{4}\/\d{2}\/\d{2}$/ // YYYY/MM/DD
      ];
      if (!knownFormats.some((regex) => regex.test(input))) return null;
    }

    // ✅ Standard Date Parsing
    const parsed = new Date(input);
    return isNaN(parsed.getTime()) ? null : new DateTime(parsed);
  }

  // ✅ Optional: Strict Mode Parsing
  static parseStrict(input: string): DateTime | null {
    return this.parse(input, true);
  }

  recur(interval: number, unit: TimeUnit, maxOccurrences?: number): Recurrence {
    return new Recurrence(this, interval, unit, maxOccurrences);
  }

  format(pattern: string): string {
    const tokens: Record<string, string> = {
      YYYY: this.date.getUTCFullYear().toString(),
      MM: String(this.date.getUTCMonth() + 1).padStart(2, "0"),
      DD: String(this.date.getUTCDate()).padStart(2, "0"),
      HH: String(this.date.getUTCHours()).padStart(2, "0"),
      mm: String(this.date.getUTCMinutes()).padStart(2, "0"),
      ss: String(this.date.getUTCSeconds()).padStart(2, "0"),
      SSS: String(this.date.getUTCMilliseconds()).padStart(3, "0"),
    };

    return pattern.replace(/\b(YYYY|MM|DD|HH|mm|ss|SSS)\b/g, (match) => tokens[match]);
  }

  // ✅ Add time to the current date
  add(value: number, unit: TimeUnit): DateTime {
    const newDate = new Date(this.date);
    switch (unit) {
      case TimeUnit.Milliseconds:
        newDate.setMilliseconds(newDate.getMilliseconds() + value);
        break;
      case TimeUnit.Seconds:
        newDate.setSeconds(newDate.getSeconds() + value);
        break;
      case TimeUnit.Minutes:
        newDate.setMinutes(newDate.getMinutes() + value);
        break;
      case TimeUnit.Hours:
        newDate.setHours(newDate.getHours() + value);
        break;
      case TimeUnit.Days:
        newDate.setDate(newDate.getDate() + value);
        break;
      case TimeUnit.Weeks:
        newDate.setDate(newDate.getDate() + value * 7);
        break;
      case TimeUnit.Months:
        newDate.setMonth(newDate.getMonth() + value);
        break;
      case TimeUnit.Years:
        newDate.setFullYear(newDate.getFullYear() + value);
        break;
    }
    return new DateTime(newDate);
  }

  // ✅ Subtract time (uses `add()` with negative values)
  subtract(value: number, unit: TimeUnit): DateTime {
    return this.add(-value, unit);
  }

  // ✅ Overload signatures
  diff(other: DateTime, unit: TimeUnit): number;
  diff(other: DateTime): Duration;

  // ✅ Single implementation that supports both
  diff(other: DateTime, unit?: TimeUnit): number | Duration {
    const thisDate = this.date;
    const otherDate = other.date;
    
    // Calculate difference in milliseconds using UTC to avoid DST issues
    const diffMs = thisDate.getTime() - otherDate.getTime();

    if (!unit) return Duration.from(diffMs, TimeUnit.Milliseconds);

    switch (unit) {
      case TimeUnit.Milliseconds:
        return diffMs;
      case TimeUnit.Seconds:
        return Math.floor(diffMs / 1000);
      case TimeUnit.Minutes:
        return Math.floor(diffMs / (1000 * 60));
      case TimeUnit.Hours:
        return Math.floor(diffMs / (1000 * 60 * 60));
      case TimeUnit.Days:
        return Math.floor(diffMs / (1000 * 60 * 60 * 24));
      case TimeUnit.Weeks:
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
      case TimeUnit.Months:
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30.44));
      case TimeUnit.Years:
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
    }
  }

  // ✅ Convert to an ISO 8601 string
  toISOString(): string {
    return this.date.toISOString();
  }

  // ✅ Get timestamp in milliseconds
  getTime(): number {
    return this.date.getTime();
  }

  
  // ✅ Check if this DateTime is in a leap year
  isInLeapYear(): boolean {
    const year = this.date.getFullYear();
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  // ✅ Check if this DateTime is in Daylight Saving Time (DST)
  isInDST(): boolean {
    const janOffset = new Date(this.date.getFullYear(), 0, 1).getTimezoneOffset();
    const julOffset = new Date(this.date.getFullYear(), 6, 1).getTimezoneOffset();
    return this.date.getTimezoneOffset() < Math.max(janOffset, julOffset);
  }

  // ✅ Get the time zone offset in minutes (or formatted string)
  getTimeZoneOffset(formatted = false): string | number {
    const offsetMinutes = this.date.getTimezoneOffset();
    if (!formatted) return offsetMinutes;
    const absOffset = Math.abs(offsetMinutes);
    const hours = Math.floor(absOffset / 60);
    const minutes = absOffset % 60;
    return `${offsetMinutes < 0 ? "+" : "-"}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  // ✅ Convert to another time zone (Intl API)
  convertToTimeZone(targetTimeZone: string): DateTime {
    try {
      const isoString = this.date.toISOString();
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: targetTimeZone,
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZoneName: "short"
      });

      const parts = formatter.formatToParts(new Date(isoString));
      const values: Record<string, string> = {};
      parts.forEach(({ type, value }) => {
        if (type !== "literal") values[type] = value;
      });

      const convertedDateString = `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}.000Z`;
      return new DateTime(new Date(convertedDateString));
    } catch (e) {
      throw new Error(`Invalid time zone: ${targetTimeZone}`);
    }
  }

  // ✅ Get the time zone name
  getTimeZoneName(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  // ✅ Helper function to convert time units to milliseconds
  private static getUnitMilliseconds(unit: string): number {
    switch (unit) {
      case "seconds":
      case "second": return 1000;
      case "minutes":
      case "minute": return 1000 * 60;
      case "hours":
      case "hour": return 1000 * 60 * 60;
      case "days":
      case "day": return 1000 * 60 * 60 * 24;
      case "weeks":
      case "week": return 1000 * 60 * 60 * 24 * 7;
      case "months":
      case "month": return 1000 * 60 * 60 * 24 * 30.44; // Approximate month length
      case "years":
      case "year": return 1000 * 60 * 60 * 24 * 365.25; // Leap year safe
      default: return 0;
    }
  }
}
