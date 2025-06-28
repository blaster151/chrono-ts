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

  static fromDateTimes(start: DateTime, end: DateTime): Interval {
    return new Interval(start, end);
  }

  length(unit: TimeUnit): number {
    return this.end.diff(this.start, unit);
  }

  /**
   * Check if this interval overlaps with another interval
   */
  isOverlapping(other: Interval): boolean {
    return this.start < other.end && this.end > other.start;
  }

  /**
   * Get the intersection of this interval with another interval
   */
  intersection(other: Interval): Interval | null {
    if (!this.isOverlapping(other)) return null;
    return Interval.fromDateTimes(
      this.start > other.start ? this.start : other.start,
      this.end < other.end ? this.end : other.end
    );
  }

  /**
   * Get the union of this interval with another interval
   */
  union(other: Interval): Interval | null {
    if (!this.isOverlapping(other) && !this.isAdjacent(other)) return null;
    return Interval.fromDateTimes(
      this.start < other.start ? this.start : other.start,
      this.end > other.end ? this.end : other.end
    );
  }

  /**
   * Check if this interval is adjacent to another interval
   */
  isAdjacent(other: Interval): boolean {
    return this.end.diff(other.start, TimeUnit.Milliseconds) === 0 ||
           other.end.diff(this.start, TimeUnit.Milliseconds) === 0;
  }

  /**
   * Merge overlapping or adjacent intervals
   */
  static merge(intervals: Interval[]): Interval[] {
    if (intervals.length <= 1) return intervals;

    const sorted = [...intervals].sort((a, b) => a.start.diff(b.start, TimeUnit.Milliseconds));
    const merged: Interval[] = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      if (last.isOverlapping(sorted[i]) || last.isAdjacent(sorted[i])) {
        merged[merged.length - 1] = last.union(sorted[i])!;
      } else {
        merged.push(sorted[i]);
      }
    }

    return merged;
  }

  format(formatStr: string): string {
    return `${this.start.format(formatStr)} → ${this.end.format(formatStr)}`;
  }
}
