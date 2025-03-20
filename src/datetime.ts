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
      return new DateTime(input);
    }
    if (typeof input === "string") {
      // Handle ISO string with timezone
      if (input.includes("Z") || input.includes("+") || input.includes("-")) {
        return new DateTime(new Date(input));
      }

      // Handle common non-ISO formats
      const formats = [
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // MM/DD/YYYY
        /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/, // YYYY/MM/DD
        /^(\d{4})-(\d{1,2})-(\d{1,2})$/,   // YYYY-MM-DD
      ];

      for (const format of formats) {
        const match = input.match(format);
        if (match) {
          // For MM/DD/YYYY format, rearrange to YYYY-MM-DD
          const [_, ...parts] = match;
          const dateStr = format === formats[0] 
            ? `${parts[2]}-${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}`
            : `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
          
          // Create UTC date
          const parsed = new Date(dateStr + "T00:00:00Z");
          if (!isNaN(parsed.getTime())) {
            return new DateTime(parsed);
          }
        }
      }

      // Fallback to standard parsing
      const parsed = new Date(input);
      if (!isNaN(parsed.getTime())) {
        return new DateTime(parsed);
      }
    }
    throw new Error("Invalid date input");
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
  // Use UTC timestamps to avoid DST issues
  const thisUTC = Date.UTC(
    this.date.getUTCFullYear(),
    this.date.getUTCMonth(),
    this.date.getUTCDate(),
    this.date.getUTCHours(),
    this.date.getUTCMinutes(),
    this.date.getUTCSeconds(),
    this.date.getUTCMilliseconds()
  );
  const otherUTC = Date.UTC(
    other.date.getUTCFullYear(),
    other.date.getUTCMonth(),
    other.date.getUTCDate(),
    other.date.getUTCHours(),
    other.date.getUTCMinutes(),
    other.date.getUTCSeconds(),
    other.date.getUTCMilliseconds()
  );
  const diffMs = thisUTC - otherUTC; // Swap back to original order

  if (!unit) return Duration.from(diffMs, TimeUnit.Milliseconds);

  switch (unit) {
    case TimeUnit.Milliseconds:
      return diffMs;
    case TimeUnit.Seconds:
      return diffMs / 1000;
    case TimeUnit.Minutes:
      return diffMs / (1000 * 60);
    case TimeUnit.Hours:
      return diffMs / (1000 * 60 * 60);
    case TimeUnit.Days:
      return diffMs / (1000 * 60 * 60 * 24);
    case TimeUnit.Weeks:
      return diffMs / (1000 * 60 * 60 * 24 * 7);
    case TimeUnit.Months:
      return diffMs / (1000 * 60 * 60 * 24 * 30.44); // Approximate
    case TimeUnit.Years:
      return diffMs / (1000 * 60 * 60 * 24 * 365.25); // Leap year safe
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
}
