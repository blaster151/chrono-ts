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

  // ✅ Check if this interval overlaps with another
  overlaps(other: Interval): boolean {
    return this.start < other.end && this.end > other.start;
  }

  // ✅ Get the overlapping portion of two intervals
  intersection(other: Interval): Interval | null {
    if (!this.overlaps(other)) return null;
    return Interval.fromDateTimes(
      this.start > other.start ? this.start : other.start,
      this.end < other.end ? this.end : other.end
    );
  }

  // ✅ Merge two overlapping or adjacent intervals
  merge(other: Interval): Interval | null {
    if (!this.overlaps(other) && !this.adjacentTo(other)) return null;
    return Interval.fromDateTimes(
      this.start < other.start ? this.start : other.start,
      this.end > other.end ? this.end : other.end
    );
  }

  // ✅ Merge multiple overlapping or adjacent intervals into a single list
  static mergeAll(intervals: Interval[]): Interval[] {
    if (intervals.length === 0) return [];

    const sorted = intervals.sort((a, b) => a.start.diff(b.start, TimeUnit.Milliseconds));
    const merged: Interval[] = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      if (last.overlaps(sorted[i]) || last.adjacentTo(sorted[i])) {
        merged[merged.length - 1] = last.merge(sorted[i])!;
      } else {
        merged.push(sorted[i]);
      }
    }

    return merged;
  }

  // ✅ Check if this interval is adjacent to another
  adjacentTo(other: Interval): boolean {
    return this.end.diff(other.start, TimeUnit.Milliseconds) === 0 ||
           other.end.diff(this.start, TimeUnit.Milliseconds) === 0;
  }

  format(formatStr: string): string {
    return `${this.start.format(formatStr)} → ${this.end.format(formatStr)}`;
  }
}
