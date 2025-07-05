import { describe, test, expect } from 'vitest';
import { 
  DateTime, 
  Interval, 
  TimeUnits,
  formatRFC7231, 
  formatRFC3339, 
  formatISO9075, 
  formatIntl,
  parseRFC7231,
  parseRFC3339,
  parseISO9075,
  parseAnyFormat
} from '../src/index';

describe('New Features', () => {
  describe('Nearest Weekday', () => {
    test('should find nearest Sunday from Tuesday', () => {
      const tuesday = DateTime.from('2024-01-16')!; // Tuesday
      const nearest = tuesday.nearestWeekday('sunday');
      expect(nearest.getDay()).toBe(0); // Sunday
      expect(nearest.format('YYYY-MM-DD')).toBe('2024-01-14'); // Previous Sunday (closer)
    });

    test('should find nearest Friday from Tuesday', () => {
      const tuesday = DateTime.from('2024-01-16')!; // Tuesday
      const nearest = tuesday.nearestWeekday(5); // Friday
      expect(nearest.getDay()).toBe(5); // Friday
      expect(nearest.format('YYYY-MM-DD')).toBe('2024-01-19'); // Next Friday
    });

    test('should return same date if already on target weekday', () => {
      const sunday = DateTime.from('2024-01-14')!; // Sunday
      const nearest = sunday.nearestWeekday('sunday');
      expect(nearest.format('YYYY-MM-DD')).toBe('2024-01-14');
    });

    test('should support direction parameter', () => {
      const tuesday = DateTime.from('2024-01-16')!; // Tuesday
      
      const forward = tuesday.nearestWeekday('sunday', 'forward');
      expect(forward.format('YYYY-MM-DD')).toBe('2024-01-21'); // Next Sunday
      
      const backward = tuesday.nearestWeekday('sunday', 'backward');
      expect(backward.format('YYYY-MM-DD')).toBe('2024-01-14'); // Previous Sunday
    });

    test('should support alias methods', () => {
      const tuesday = DateTime.from('2024-01-16')!;
      
      const next = tuesday.nextWeekday('friday');
      const prev = tuesday.previousWeekday('monday');
      
      expect(next.format('YYYY-MM-DD')).toBe('2024-01-19');
      expect(prev.format('YYYY-MM-DD')).toBe('2024-01-15');
    });

    test('should handle various weekday name formats', () => {
      const date = DateTime.from('2024-01-16')!;
      
      expect(date.nearestWeekday('mon').getDay()).toBe(1);
      expect(date.nearestWeekday('monday').getDay()).toBe(1);
      expect(date.nearestWeekday('tue').getDay()).toBe(2);
      expect(date.nearestWeekday('wednesday').getDay()).toBe(3);
      expect(date.nearestWeekday('thurs').getDay()).toBe(4);
    });

    test('should throw error for invalid weekday', () => {
      const date = DateTime.from('2024-01-16')!;
      expect(() => date.nearestWeekday('invalid')).toThrow();
      expect(() => date.nearestWeekday(7)).toThrow();
      expect(() => date.nearestWeekday(-1)).toThrow();
    });
  });

  describe('Interval Overlapping Range', () => {
    test('should find overlapping range of multiple intervals', () => {
      const interval1 = Interval.fromDateTimes(
        DateTime.from('2024-01-10')!,
        DateTime.from('2024-01-20')!
      );
      const interval2 = Interval.fromDateTimes(
        DateTime.from('2024-01-15')!,
        DateTime.from('2024-01-25')!
      );
      const interval3 = Interval.fromDateTimes(
        DateTime.from('2024-01-12')!,
        DateTime.from('2024-01-18')!
      );
      
      const overlap = Interval.getOverlappingRange([interval1, interval2, interval3]);
      
      expect(overlap).not.toBeNull();
      expect(overlap!.start.format('YYYY-MM-DD')).toBe('2024-01-15');
      expect(overlap!.end.format('YYYY-MM-DD')).toBe('2024-01-18');
    });

    test('should return null when no common overlap', () => {
      const interval1 = Interval.fromDateTimes(
        DateTime.from('2024-01-10')!,
        DateTime.from('2024-01-15')!
      );
      const interval2 = Interval.fromDateTimes(
        DateTime.from('2024-01-20')!,
        DateTime.from('2024-01-25')!
      );
      
      const overlap = Interval.getOverlappingRange([interval1, interval2]);
      expect(overlap).toBeNull();
    });

    test('should return single interval when only one provided', () => {
      const interval = Interval.fromDateTimes(
        DateTime.from('2024-01-10')!,
        DateTime.from('2024-01-20')!
      );
      
      const overlap = Interval.getOverlappingRange([interval]);
      expect(overlap).toBe(interval);
    });

    test('should find all overlapping ranges', () => {
      const intervals = [
        Interval.fromDateTimes(DateTime.from('2024-01-10')!, DateTime.from('2024-01-20')!),
        Interval.fromDateTimes(DateTime.from('2024-01-15')!, DateTime.from('2024-01-25')!),
        Interval.fromDateTimes(DateTime.from('2024-01-30')!, DateTime.from('2024-02-05')!)
      ];
      
      const overlaps = Interval.getAllOverlappingRanges(intervals);
      expect(overlaps).toHaveLength(1); // Only one pair overlaps
      expect(overlaps[0].start.format('YYYY-MM-DD')).toBe('2024-01-15');
      expect(overlaps[0].end.format('YYYY-MM-DD')).toBe('2024-01-20');
    });

    test('should find gaps between intervals', () => {
      const intervals = [
        Interval.fromDateTimes(DateTime.from('2024-01-10')!, DateTime.from('2024-01-15')!),
        Interval.fromDateTimes(DateTime.from('2024-01-20')!, DateTime.from('2024-01-25')!)
      ];
      
      const gaps = Interval.findGaps(intervals);
      expect(gaps).toHaveLength(1);
      expect(gaps[0].start.format('YYYY-MM-DD')).toBe('2024-01-15');
      expect(gaps[0].end.format('YYYY-MM-DD')).toBe('2024-01-20');
    });
  });

  describe('RFC7231 Format', () => {
    test('should format as RFC7231', () => {
      const date = new Date(Date.UTC(1994, 10, 6, 8, 49, 37)); // Nov 6, 1994
      const formatted = formatRFC7231(date);
      expect(formatted).toBe('Sun, 06 Nov 1994 08:49:37 GMT');
    });

    test('should parse RFC7231', () => {
      const parsed = parseRFC7231('Sun, 06 Nov 1994 08:49:37 GMT');
      expect(parsed).not.toBeNull();
      expect(parsed!.format('YYYY-MM-DD')).toBe('1994-11-06');
    });

    test('should round-trip RFC7231', () => {
      const original = DateTime.from('2024-01-15T12:30:45Z')!;
      const formatted = original.toRFC7231();
      const parsed = DateTime.fromRFC7231(formatted);
      
      expect(parsed).not.toBeNull();
      expect(parsed!.toISOString()).toBe(original.toISOString());
    });
  });

  describe('RFC3339 Format', () => {
    test('should format as RFC3339 with offset', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45); // Local time
      const formatted = formatRFC3339(date);
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    });

    test('should format as RFC3339 without offset', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const formatted = formatRFC3339(date, false);
      expect(formatted).toBe('2024-01-15T12:30:45');
    });

    test('should parse RFC3339 with Z suffix', () => {
      const parsed = parseRFC3339('2024-01-15T12:30:45Z');
      expect(parsed).not.toBeNull();
      expect(parsed!.format('YYYY-MM-DD')).toBe('2024-01-15');
    });

    test('should parse RFC3339 with offset', () => {
      const parsed = parseRFC3339('2024-01-15T12:30:45-08:00');
      expect(parsed).not.toBeNull();
      expect(parsed!.format('YYYY-MM-DD')).toBe('2024-01-15');
    });

    test('should round-trip RFC3339', () => {
      const original = DateTime.from('2024-01-15T12:30:45')!;
      const formatted = original.toRFC3339();
      const parsed = DateTime.fromRFC3339(formatted);
      
      expect(parsed).not.toBeNull();
    });
  });

  describe('ISO9075 Format', () => {
    test('should format as ISO9075 with time', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const formatted = formatISO9075(date);
      expect(formatted).toBe('2024-01-15 12:30:45');
    });

    test('should format as ISO9075 date only', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const formatted = formatISO9075(date, false);
      expect(formatted).toBe('2024-01-15');
    });

    test('should parse ISO9075 with time', () => {
      const parsed = parseISO9075('2024-01-15 12:30:45');
      expect(parsed).not.toBeNull();
      // SQL timestamps are parsed as local time, so we check just the date part
      expect(parsed!.format('YYYY-MM-DD')).toBe('2024-01-15');
    });

    test('should parse ISO9075 date only', () => {
      const parsed = parseISO9075('2024-01-15');
      expect(parsed).not.toBeNull();
      expect(parsed!.format('YYYY-MM-DD')).toBe('2024-01-15');
    });

    test('should round-trip ISO9075', () => {
      const original = DateTime.from('2024-01-15T12:30:45')!;
      const formatted = original.toISO9075();
      const parsed = DateTime.fromISO9075(formatted);
      
      expect(parsed).not.toBeNull();
      // Check that the formatted string contains the expected format
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
      expect(parsed!.format('YYYY-MM-DD')).toBe('2024-01-15');
    });
  });

  describe('Enhanced Intl Formatting', () => {
    test('should format with presets', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      
      const full = formatIntl(date, 'full');
      expect(full).toContain('Monday');
      expect(full).toContain('January');
      expect(full).toContain('2024');
      
      const short = formatIntl(date, 'short');
      expect(short).toMatch(/\d{1,2}\/\d{1,2}\/\d{2}/);
    });

    test('should support different locales', () => {
      const date = new Date(2024, 0, 15);
      const english = formatIntl(date, 'long', 'en-US');
      const french = formatIntl(date, 'long', 'fr-FR');
      
      expect(english).toContain('Monday');
      expect(french).toContain('lundi');
    });

    test('should throw error for invalid preset', () => {
      const date = new Date();
      expect(() => formatIntl(date, 'invalid')).toThrow();
    });
  });

  describe('Parse Any Format', () => {
    test('should parse various formats automatically', () => {
      const formats = [
        '2024-01-15T12:30:45Z',                    // ISO
        'Sun, 06 Nov 1994 08:49:37 GMT',           // RFC7231
        '2024-01-15T12:30:45-08:00',               // RFC3339
        '2024-01-15 12:30:45',                     // ISO9075
        'Mon, 15 Jan 2024 12:30:45 +0000'         // RFC2822
      ];
      
      formats.forEach(format => {
        const parsed = parseAnyFormat(format);
        expect(parsed).not.toBeNull();
        expect(parsed!.getYear()).toBeGreaterThan(1990);
      });
    });

    test('should return null for invalid format', () => {
      const parsed = parseAnyFormat('invalid date string');
      expect(parsed).toBeNull();
    });
  });

  describe('Integration Tests', () => {
    test('should work with business scenario', () => {
      // Find next Friday meeting
      const today = DateTime.from('2024-01-16')!; // Tuesday
      const nextFriday = today.nextWeekday('friday');
      
      // Create meeting intervals  
      const meeting1 = Interval.fromDateTimes(
        nextFriday.add(9, TimeUnits.Hours),
        nextFriday.add(10, TimeUnits.Hours).add(30, TimeUnits.Minutes)
      );
      const meeting2 = Interval.fromDateTimes(
        nextFriday.add(10, TimeUnits.Hours),
        nextFriday.add(11, TimeUnits.Hours)
      );
      
      // Check for conflicts
      const overlap = Interval.getOverlappingRange([meeting1, meeting2]);
      expect(overlap).not.toBeNull();
      expect(overlap!.length(TimeUnits.Minutes)).toBe(30); // 30 minute conflict
      
      // Format for HTTP header
      const httpDate = nextFriday.toRFC7231();
      expect(httpDate).toMatch(/Fri, \d{2} Jan 2024/);
    });
  });
}); 