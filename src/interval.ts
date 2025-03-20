import { DateTime, TimeUnit } from "./datetime";
import { Duration } from "./duration";

export class Interval {
  readonly start: DateTime;
  readonly end: DateTime;

  private constructor(start: DateTime, end: DateTime) {
    if (start > end) throw new Error("Start date must be before end date.");
    this.start = start;
    this.end = end;
  }

  // ✅ Create an interval from two DateTime objects
  static fromDateTimes(start: DateTime, end: DateTime): Interval {
    return new Interval(start, end);
  }

  // ✅ Create an interval using a start date and a duration
  static fromDuration(start: DateTime, duration: Duration): Interval {
    return new Interval(start, start.add(duration.as(TimeUnit.Milliseconds), TimeUnit.Milliseconds));
  }

  // ✅ Check if a DateTime falls within the interval
  contains(dt: DateTime): boolean {
    return dt >= this.start && dt <= this.end;
  }

  // ✅ Get the length of the interval in a given time unit
  length(unit: TimeUnit): number {
    return this.end.diff(this.start, unit);
  }

  // ✅ Shift the interval forward or backward
  shift(duration: Duration): Interval {
    return new Interval(this.start.add(duration.as(TimeUnit.Milliseconds), TimeUnit.Milliseconds),
                        this.end.add(duration.as(TimeUnit.Milliseconds), TimeUnit.Milliseconds));
  }

  // ✅ Extend the interval in either direction
  extend(duration: Duration): Interval {
    return new Interval(this.start, this.end.add(duration.as(TimeUnit.Milliseconds), TimeUnit.Milliseconds));
  }

  // ✅ Format interval as a string
  format(formatStr: string): string {
    return `${this.start.format(formatStr)} → ${this.end.format(formatStr)}`;
  }
}
