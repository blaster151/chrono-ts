export enum TimeUnit {
  Milliseconds = "milliseconds",
  Seconds = "seconds",
  Minutes = "minutes",
  Hours = "hours",
  Days = "days",
  Weeks = "weeks",
  Months = "months",
  Years = "years"
}

export class DateTime {
  private readonly date: Date;

  private constructor(date: Date) {
    this.date = new Date(date.getTime()); // Ensuring immutability
  }

  static now(): DateTime {
    return new DateTime(new Date());
  }

  static from(input: string | number | Date): DateTime {
    if (typeof input === "number") {
      return new DateTime(new Date(input));
    } else if (input instanceof Date) {
      return new DateTime(input);
    } else if (typeof input === "string") {
      return this.parse(input) || new DateTime(new Date()); // Fallback to now
    }
    throw new Error("Invalid date input");
  }

  static parse(input: string): DateTime | null {
    input = input.trim().toLowerCase();

    // ✅ Direct Date Parsing (YYYY-MM-DD, MM/DD/YYYY, etc.)
    const directParse = new Date(input);
    if (!isNaN(directParse.getTime())) return new DateTime(directParse);

    // ✅ Recognizing Named Dates ("yesterday", "tomorrow", "next week")
    const today = new Date();
    if (input === "yesterday") return new DateTime(new Date(today.setDate(today.getDate() - 1)));
    if (input === "tomorrow") return new DateTime(new Date(today.setDate(today.getDate() + 1)));
    if (input === "next week") return new DateTime(new Date(today.setDate(today.getDate() + 7)));

    // ✅ Human-Friendly Duration Parsing ("1hr 6m", "2 days", etc.)
    const durationRegex = /(\d+)\s*(ms|milli|milliseconds|s|sec|seconds|h|hr|hours|d|days|w|weeks|mo|months|y|yr|years)/g;
    let match;
    let durationMs = 0;
    while ((match = durationRegex.exec(input)) !== null) {
      const value = parseInt(match[1], 10);
      const unit = match[2];

      switch (unit) {
        case "ms": case "milli": case "milliseconds": durationMs += value; break;
        case "s": case "sec": case "seconds": durationMs += value * 1000; break;
        case "m": case "min": case "minutes": durationMs += value * 60 * 1000; break;
        case "h": case "hr": case "hours": durationMs += value * 60 * 60 * 1000; break;
        case "d": case "days": durationMs += value * 24 * 60 * 60 * 1000; break;
        case "w": case "weeks": durationMs += value * 7 * 24 * 60 * 60 * 1000; break;
        case "mo": case "months": durationMs += value * 30 * 24 * 60 * 60 * 1000; break; // Approximate
        case "y": case "yr": case "years": durationMs += value * 365 * 24 * 60 * 60 * 1000; break; // Approximate
      }
    }
    if (durationMs) return new DateTime(new Date(Date.now() + durationMs));

    return null;
  }

  // 🚨 Strict parsing (fails fast)
  static parseStrict(input: string): DateTime | null {
    const strict = true;
    return this.parseInternal(input, strict);
  }

  private static parseInternal(input: string, strict: boolean): DateTime | null {
    input = input.trim().toLowerCase();

    // ✅ Strict Mode: Only accept predefined formats
    if (strict) {
      const knownFormats = [/^\d{4}-\d{2}-\d{2}$/, /^\d{2}\/\d{2}\/\d{4}$/, /^\d{4}\/\d{2}\/\d{2}$/];
      if (!knownFormats.some((regex) => regex.test(input))) return null;
    }

    // ✅ Direct Date Parsing
    const directParse = new Date(input);
    if (!isNaN(directParse.getTime())) return new DateTime(directParse);

    // ✅ Relative Terms (allowed in `parse()` but not in `parseStrict()`)
    if (!strict) {
      if (input === "yesterday") return new DateTime(new Date(Date.now() - 86400000));
      if (input === "tomorrow") return new DateTime(new Date(Date.now() + 86400000));
      if (input === "next week") return new DateTime(new Date(Date.now() + 7 * 86400000));
    }

    return null; // 🚨 Fail fast in strict mode
  }
}
