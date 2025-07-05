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
    return this.end.diff(this.start, unit) as number;
  }

  /**
   * Convert this interval to a Duration object with calendar-aware units
   * This provides the same functionality as date-fns intervalToDuration
   */
  toDuration(): Duration {
    // Get the total milliseconds between the dates
    const totalMs = this.end.getTime() - this.start.getTime();
    
    // Use Duration's smart calendar conversion
    return Duration.fromMillisecondsWithCalendarUnits(totalMs);
  }

  /**
   * Check if a date falls within this interval (inclusive)
   * Equivalent to date-fns isWithinInterval
   */
  contains(date: DateTime): boolean {
    return (date.isSameOrAfter(this.start) && date.isSameOrBefore(this.end));
  }

  /**
   * Alias for contains() - more intuitive naming
   */
  includes(date: DateTime): boolean {
    return this.contains(date);
  }

  /**
   * Check if this interval overlaps with another interval
   */
  isOverlapping(other: Interval): boolean {
    return this.start.isBefore(other.end) && this.end.isAfter(other.start);
  }

  /**
   * Get the intersection of this interval with another interval
   */
  intersection(other: Interval): Interval | null {
    if (!this.isOverlapping(other)) return null;
    return Interval.fromDateTimes(
      this.start.isAfter(other.start) ? this.start : other.start,
      this.end.isBefore(other.end) ? this.end : other.end
    );
  }

  /**
   * Get the union of this interval with another interval
   */
  union(other: Interval): Interval | null {
    if (!this.isOverlapping(other) && !this.isAdjacent(other)) return null;
    return Interval.fromDateTimes(
      this.start.isBefore(other.start) ? this.start : other.start,
      this.end.isAfter(other.end) ? this.end : other.end
    );
  }

  /**
   * Check if this interval is adjacent to another interval
   */
  isAdjacent(other: Interval): boolean {
    return (this.end.diff(other.start, TimeUnit.Milliseconds) as number) === 0 ||
           (other.end.diff(this.start, TimeUnit.Milliseconds) as number) === 0;
  }

  /**
   * Merge overlapping or adjacent intervals
   */
  static merge(intervals: Interval[]): Interval[] {
    if (intervals.length <= 1) return intervals;

    const sorted = [...intervals].sort((a, b) => a.start.diff(b.start, TimeUnit.Milliseconds) as number);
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

  /**
   * Get the overlapping range of multiple intervals
   * Returns the intersection of ALL intervals, or null if there's no common overlap
   */
  static getOverlappingRange(intervals: Interval[]): Interval | null {
    if (intervals.length === 0) return null;
    if (intervals.length === 1) return intervals[0];

    // Start with the first interval
    let overlap = intervals[0];

    // Find intersection with each subsequent interval
    for (let i = 1; i < intervals.length; i++) {
      const intersection = overlap.intersection(intervals[i]);
      if (!intersection) {
        return null; // No common overlap
      }
      overlap = intersection;
    }

    return overlap;
  }

  /**
   * Get all overlapping ranges from an array of intervals
   * Returns an array of intervals where each represents an overlapping region
   */
  static getAllOverlappingRanges(intervals: Interval[]): Interval[] {
    if (intervals.length <= 1) return intervals;

    const overlaps: Interval[] = [];
    
    // Compare each pair of intervals
    for (let i = 0; i < intervals.length; i++) {
      for (let j = i + 1; j < intervals.length; j++) {
        const intersection = intervals[i].intersection(intervals[j]);
        if (intersection) {
          overlaps.push(intersection);
        }
      }
    }

    // Merge any overlapping overlap ranges
    return Interval.merge(overlaps);
  }

  /**
   * Find gaps between intervals
   * Returns an array of intervals representing the gaps
   */
  static findGaps(intervals: Interval[], withinRange?: Interval): Interval[] {
    if (intervals.length === 0) {
      return withinRange ? [withinRange] : [];
    }

    // Sort intervals by start time
    const sorted = [...intervals].sort((a, b) => a.start.diff(b.start, TimeUnit.Milliseconds) as number);
    const gaps: Interval[] = [];

    // If we have a bounding range, check gap before first interval
    if (withinRange && sorted[0].start.isAfter(withinRange.start)) {
      gaps.push(Interval.fromDateTimes(withinRange.start, sorted[0].start));
    }

    // Find gaps between consecutive intervals
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];
      
      if (current.end.isBefore(next.start)) {
        gaps.push(Interval.fromDateTimes(current.end, next.start));
      }
    }

    // If we have a bounding range, check gap after last interval
    if (withinRange && sorted[sorted.length - 1].end.isBefore(withinRange.end)) {
      gaps.push(Interval.fromDateTimes(sorted[sorted.length - 1].end, withinRange.end));
    }

    return gaps;
  }

  format(formatStr: string): string {
    return `${this.start.format(formatStr)} → ${this.end.format(formatStr)}`;
  }
}
