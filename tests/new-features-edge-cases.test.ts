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

describe('New Features Edge Cases', () => {
  describe('Nearest Weekday Edge Cases', () => {
    test('should handle year boundaries correctly', () => {
      // Dec 31, 2023 was a Sunday
      const dec31 = DateTime.from('2023-12-31')!; // Sunday
      const nearestMonday = dec31.nearestWeekday('monday');
      
      // Should go to next Monday (Jan 1, 2024) which is 1 day away vs 6 days backward
      expect(nearestMonday.format('YYYY-MM-DD')).toBe('2024-01-01');
      expect(nearestMonday.getYear()).toBe(2024);
    });

    test('should handle month boundaries correctly', () => {
      // Feb 28, 2024 was a Wednesday
      const feb28 = DateTime.from('2024-02-28')!; // Wednesday
      const nearestFriday = feb28.nearestWeekday('friday');
      
      // Should go to next Friday (March 1, 2024) which is 2 days away vs 5 days backward
      expect(nearestFriday.format('YYYY-MM-DD')).toBe('2024-03-01');
      expect(nearestFriday.getMonth()).toBe(2); // March (0-indexed)
    });

    test('should handle leap year February 29th', () => {
      const feb29 = DateTime.from('2024-02-29')!; // Thursday (leap year)
      const nearestSunday = feb29.nearestWeekday('sunday');
      
      // Should go to March 3, 2024 (Sunday) - closest
      expect(nearestSunday.format('YYYY-MM-DD')).toBe('2024-03-03');
    });

    test('should handle case-insensitive weekday names', () => {
      const date = DateTime.from('2024-01-16')!;
      
      expect(date.nearestWeekday('MONDAY').getDay()).toBe(1);
      expect(date.nearestWeekday('Monday').getDay()).toBe(1);
      expect(date.nearestWeekday('mOnDaY').getDay()).toBe(1);
      expect(date.nearestWeekday('MON').getDay()).toBe(1);
    });

    test('should handle edge weekday abbreviations', () => {
      const date = DateTime.from('2024-01-16')!;
      
      expect(date.nearestWeekday('tues').getDay()).toBe(2);
      expect(date.nearestWeekday('thur').getDay()).toBe(4);
      expect(date.nearestWeekday('thurs').getDay()).toBe(4);
    });

    test('should throw for completely invalid weekday strings', () => {
      const date = DateTime.from('2024-01-16')!;
      
      expect(() => date.nearestWeekday('')).toThrow();
      expect(() => date.nearestWeekday('invalid')).toThrow();
      expect(() => date.nearestWeekday('123')).toThrow();
      expect(() => date.nearestWeekday('monday123')).toThrow();
    });

    test('should throw for out-of-range weekday numbers', () => {
      const date = DateTime.from('2024-01-16')!;
      
      expect(() => date.nearestWeekday(-1)).toThrow();
      expect(() => date.nearestWeekday(7)).toThrow();
      expect(() => date.nearestWeekday(100)).toThrow();
      expect(() => date.nearestWeekday(NaN)).toThrow();
      expect(() => date.nearestWeekday(Infinity)).toThrow();
    });

    test('should handle extreme year boundaries', () => {
      const extremeDate = DateTime.from('1970-01-01')!; // Thursday
      const nearestMonday = extremeDate.nearestWeekday('monday');
      
      // Should go to previous Monday (Dec 29, 1969) since it's closer than Jan 5, 1970
      expect(nearestMonday.getYear()).toBe(1969);
      expect(nearestMonday.format('YYYY-MM-DD')).toBe('1969-12-29');
    });

    test('should handle same weekday correctly', () => {
      const monday = DateTime.from('2024-01-15')!; // Monday
      const nearestMonday = monday.nearestWeekday('monday');
      
      expect(nearestMonday.format('YYYY-MM-DD')).toBe('2024-01-15');
      expect(nearestMonday === monday).toBe(true); // Should return same instance
    });
  });

  describe('Interval Overlapping Range Edge Cases', () => {
    test('should handle empty array input', () => {
      const result = Interval.getOverlappingRange([]);
      expect(result).toBeNull();
    });

    test('should handle identical intervals', () => {
      const start = DateTime.from('2024-01-15')!;
      const end = DateTime.from('2024-01-20')!;
      
      const interval1 = Interval.fromDateTimes(start, end);
      const interval2 = Interval.fromDateTimes(start, end);
      
      const overlap = Interval.getOverlappingRange([interval1, interval2]);
      expect(overlap).not.toBeNull();
      expect(overlap!.start.format('YYYY-MM-DD')).toBe('2024-01-15');
      expect(overlap!.end.format('YYYY-MM-DD')).toBe('2024-01-20');
    });

    test('should handle intervals that touch at boundaries', () => {
      const interval1 = Interval.fromDateTimes(
        DateTime.from('2024-01-15')!,
        DateTime.from('2024-01-20')!
      );
      const interval2 = Interval.fromDateTimes(
        DateTime.from('2024-01-20')!,
        DateTime.from('2024-01-25')!
      );
      
      const overlap = Interval.getOverlappingRange([interval1, interval2]);
      expect(overlap).toBeNull(); // Adjacent intervals don't overlap
    });

    test('should handle zero-length intervals', () => {
      const instant = DateTime.from('2024-01-15T12:00:00')!;
      const interval = Interval.fromDateTimes(instant, instant);
      
      expect(interval.length(TimeUnits.Milliseconds)).toBe(0);
      
      const overlap = Interval.getOverlappingRange([interval]);
      expect(overlap).toBe(interval);
    });

    test('should handle year boundary intervals', () => {
      const interval1 = Interval.fromDateTimes(
        DateTime.from('2023-12-20')!,
        DateTime.from('2024-01-10')!
      );
      const interval2 = Interval.fromDateTimes(
        DateTime.from('2023-12-31')!,
        DateTime.from('2024-01-05')!
      );
      
      const overlap = Interval.getOverlappingRange([interval1, interval2]);
      expect(overlap).not.toBeNull();
      expect(overlap!.start.format('YYYY-MM-DD')).toBe('2023-12-31');
      expect(overlap!.end.format('YYYY-MM-DD')).toBe('2024-01-05');
    });

    test('should handle leap year intervals', () => {
      const interval1 = Interval.fromDateTimes(
        DateTime.from('2024-02-25')!,
        DateTime.from('2024-03-05')!
      );
      const interval2 = Interval.fromDateTimes(
        DateTime.from('2024-02-29')!,
        DateTime.from('2024-03-01')!
      );
      
      const overlap = Interval.getOverlappingRange([interval1, interval2]);
      expect(overlap).not.toBeNull();
      expect(overlap!.start.format('YYYY-MM-DD')).toBe('2024-02-29');
      expect(overlap!.end.format('YYYY-MM-DD')).toBe('2024-03-01');
    });

    test('should handle large number of intervals', () => {
      const intervals = [];
      const baseDate = DateTime.from('2024-01-15')!;
      
      // Create 100 overlapping intervals
      for (let i = 0; i < 100; i++) {
        intervals.push(Interval.fromDateTimes(
          baseDate.add(i, TimeUnits.Days),
          baseDate.add(i + 10, TimeUnits.Days)
        ));
      }
      
      const overlap = Interval.getOverlappingRange(intervals);
      expect(overlap).toBeNull(); // No common overlap across all 100
    });

    test('should handle microsecond precision intervals', () => {
      const start = DateTime.from('2024-01-15T12:00:00.000')!;
      const end = DateTime.from('2024-01-15T12:00:00.001')!;
      
      const interval = Interval.fromDateTimes(start, end);
      expect(interval.length(TimeUnits.Milliseconds)).toBe(1);
      
      const overlap = Interval.getOverlappingRange([interval]);
      expect(overlap!.length(TimeUnits.Milliseconds)).toBe(1);
    });

    test('should handle getAllOverlappingRanges with no overlaps', () => {
      const intervals = [
        Interval.fromDateTimes(DateTime.from('2024-01-01')!, DateTime.from('2024-01-05')!),
        Interval.fromDateTimes(DateTime.from('2024-01-10')!, DateTime.from('2024-01-15')!),
        Interval.fromDateTimes(DateTime.from('2024-01-20')!, DateTime.from('2024-01-25')!)
      ];
      
      const overlaps = Interval.getAllOverlappingRanges(intervals);
      expect(overlaps).toHaveLength(0);
    });

    test('should handle findGaps with no gaps', () => {
      const intervals = [
        Interval.fromDateTimes(DateTime.from('2024-01-01')!, DateTime.from('2024-01-05')!),
        Interval.fromDateTimes(DateTime.from('2024-01-05')!, DateTime.from('2024-01-10')!),
        Interval.fromDateTimes(DateTime.from('2024-01-10')!, DateTime.from('2024-01-15')!)
      ];
      
      const gaps = Interval.findGaps(intervals);
      expect(gaps).toHaveLength(0);
    });

    test('should handle findGaps with bounding range', () => {
      const intervals = [
        Interval.fromDateTimes(DateTime.from('2024-01-05')!, DateTime.from('2024-01-10')!)
      ];
      
      const boundingRange = Interval.fromDateTimes(
        DateTime.from('2024-01-01')!,
        DateTime.from('2024-01-15')!
      );
      
      const gaps = Interval.findGaps(intervals, boundingRange);
      expect(gaps).toHaveLength(2); // Before and after
      expect(gaps[0].start.format('YYYY-MM-DD')).toBe('2024-01-01');
      expect(gaps[0].end.format('YYYY-MM-DD')).toBe('2024-01-05');
      expect(gaps[1].start.format('YYYY-MM-DD')).toBe('2024-01-10');
      expect(gaps[1].end.format('YYYY-MM-DD')).toBe('2024-01-15');
    });
  });

  describe('RFC7231 Format Edge Cases', () => {
    test('should handle year boundaries', () => {
      const newYear = new Date(Date.UTC(2024, 0, 1, 0, 0, 0)); // Jan 1, 2024
      const formatted = formatRFC7231(newYear);
      expect(formatted).toBe('Mon, 01 Jan 2024 00:00:00 GMT');
    });

    test('should handle leap year February 29th', () => {
      const leapDay = new Date(Date.UTC(2024, 1, 29, 12, 0, 0)); // Feb 29, 2024
      const formatted = formatRFC7231(leapDay);
      expect(formatted).toBe('Thu, 29 Feb 2024 12:00:00 GMT');
    });

    test('should handle extreme dates', () => {
      const extremeDate = new Date(Date.UTC(1970, 0, 1, 0, 0, 0)); // Unix epoch
      const formatted = formatRFC7231(extremeDate);
      expect(formatted).toBe('Thu, 01 Jan 1970 00:00:00 GMT');
    });

    test('should handle invalid date input', () => {
      const invalidDate = new Date('invalid');
      const formatted = formatRFC7231(invalidDate);
      expect(formatted).toMatch(/NaN/);
    });

    test('should reject malformed RFC7231 strings', () => {
      const malformedInputs = [
        'Mon, 01 Jan 2024 00:00:00',        // Missing GMT
        'Mon 01 Jan 2024 00:00:00 GMT',     // Missing comma
        'Mon, 1 Jan 2024 00:00:00 GMT',     // Single digit day
        'Mon, 01 January 2024 00:00:00 GMT', // Full month name
        'Mon, 01 Jan 24 00:00:00 GMT',      // Two digit year
        'Mon, 01 Jan 2024 25:00:00 GMT',    // Invalid hour
        'Mon, 01 Jan 2024 00:60:00 GMT',    // Invalid minute
        'Mon, 01 Jan 2024 00:00:60 GMT',    // Invalid second
        'Mon, 32 Jan 2024 00:00:00 GMT',    // Invalid day
        'Mon, 01 13th 2024 00:00:00 GMT',   // Invalid month
        ''                                   // Empty string
      ];
      
      malformedInputs.forEach(input => {
        expect(parseRFC7231(input)).toBeNull();
      });
    });

    test('should handle timezone edge cases', () => {
      const utcDate = new Date(Date.UTC(2024, 0, 15, 12, 0, 0));
      const formatted = formatRFC7231(utcDate);
      expect(formatted).toContain('GMT');
      expect(formatted).not.toContain('+');
      expect(formatted).not.toContain('-');
    });
  });

  describe('RFC3339 Format Edge Cases', () => {
    test('should handle millisecond precision', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45, 123);
      const formatted = formatRFC3339(date);
      // Should handle milliseconds in the timezone offset calculation
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    });

    test('should handle extreme timezone offsets', () => {
      // Test various timezone scenarios
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const formatted = formatRFC3339(date);
      expect(formatted).toMatch(/[+-]\d{2}:\d{2}$/);
    });

    test('should handle UTC dates correctly', () => {
      const utcDate = new Date(Date.UTC(2024, 0, 15, 12, 30, 45));
      const formatted = formatRFC3339(utcDate);
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    });

    test('should reject malformed RFC3339 strings', () => {
      const malformedInputs = [
        '2024-01-15 12:30:45Z',           // Space instead of T
        '2024-1-15T12:30:45Z',            // Single digit month
        '2024-01-5T12:30:45Z',            // Single digit day
        '2024-01-15T12:30:45',            // Missing timezone
        '2024-01-15T25:30:45Z',           // Invalid hour
        '2024-01-15T12:60:45Z',           // Invalid minute
        '2024-01-15T12:30:60Z',           // Invalid second
        '2024-01-15T12:30:45+25:00',      // Invalid timezone offset
        '2024-01-15T12:30:45+12:60',      // Invalid timezone minutes
        '2024-13-15T12:30:45Z',           // Invalid month
        '2024-01-32T12:30:45Z',           // Invalid day
        '24-01-15T12:30:45Z',             // Two digit year
        ''                                 // Empty string
      ];
      
      malformedInputs.forEach(input => {
        expect(parseRFC3339(input)).toBeNull();
      });
    });

    test('should handle leap year edge cases', () => {
      const leapDay = new Date(2024, 1, 29, 12, 0, 0); // Feb 29, 2024
      const formatted = formatRFC3339(leapDay);
      expect(formatted).toContain('2024-02-29');
      
      const parsed = parseRFC3339(formatted);
      expect(parsed).not.toBeNull();
      expect(parsed!.getMonth()).toBe(1); // February
      expect(parsed!.getDate()).toBe(29);
    });
  });

  describe('ISO9075 Format Edge Cases', () => {
    test('should handle year boundaries', () => {
      const newYear = new Date(2024, 0, 1, 0, 0, 0);
      const formatted = formatISO9075(newYear);
      expect(formatted).toBe('2024-01-01 00:00:00');
    });

    test('should handle date-only formatting', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const formatted = formatISO9075(date, false);
      expect(formatted).toBe('2024-01-15');
    });

    test('should reject malformed ISO9075 strings', () => {
      const malformedInputs = [
        '2024-1-15 12:30:45',             // Single digit month
        '2024-01-5 12:30:45',             // Single digit day
        '2024-01-15T12:30:45',            // T separator instead of space
        '2024-01-15  12:30:45',           // Double space
        '2024-01-15 25:30:45',            // Invalid hour
        '2024-01-15 12:60:45',            // Invalid minute
        '2024-01-15 12:30:60',            // Invalid second
        '2024-13-15 12:30:45',            // Invalid month
        '2024-01-32 12:30:45',            // Invalid day
        '24-01-15 12:30:45',              // Two digit year
        '2024/01/15 12:30:45',            // Wrong date separator
        ''                                 // Empty string
      ];
      
      malformedInputs.forEach(input => {
        expect(parseISO9075(input)).toBeNull();
      });
    });

    test('should handle midnight edge cases', () => {
      const midnight = new Date(2024, 0, 15, 0, 0, 0);
      const formatted = formatISO9075(midnight);
      expect(formatted).toBe('2024-01-15 00:00:00');
      
      const parsed = parseISO9075(formatted);
      expect(parsed).not.toBeNull();
      expect(parsed!.toDate().getHours()).toBe(0);
    });

    test('should handle noon edge cases', () => {
      const noon = new Date(2024, 0, 15, 12, 0, 0);
      const formatted = formatISO9075(noon);
      expect(formatted).toBe('2024-01-15 12:00:00');
      
      const parsed = parseISO9075(formatted);
      expect(parsed).not.toBeNull();
      expect(parsed!.toDate().getHours()).toBe(12);
    });
  });

  describe('Enhanced Intl Formatting Edge Cases', () => {
    test('should handle invalid locale gracefully', () => {
      const date = new Date(2024, 0, 15);
      
      // Most invalid locales should fall back to default
      const result = formatIntl(date, 'short', 'invalid-locale');
      expect(result).toBeTruthy();
    });

    test('should handle extreme dates with different locales', () => {
      const extremeDate = new Date(1970, 0, 1);
      
      const english = formatIntl(extremeDate, 'long', 'en-US');
      const french = formatIntl(extremeDate, 'long', 'fr-FR');
      
      expect(english).toBeTruthy();
      expect(french).toBeTruthy();
      expect(english).not.toBe(french);
    });

    test('should handle all preset formats', () => {
      const date = new Date(2024, 0, 15, 12, 30, 45);
      const presets = ['full', 'long', 'medium', 'short', 'time-full', 'time-short', 'iso-date', 'relative'];
      
      presets.forEach(preset => {
        const result = formatIntl(date, preset);
        expect(result).toBeTruthy();
        expect(typeof result).toBe('string');
      });
    });

    test('should throw for non-existent presets', () => {
      const date = new Date(2024, 0, 15);
      
      expect(() => formatIntl(date, 'nonexistent')).toThrow();
      expect(() => formatIntl(date, '')).toThrow();
      expect(() => formatIntl(date, 'custom-preset')).toThrow();
    });

    test('should handle leap year dates in different locales', () => {
      const leapDay = new Date(2024, 1, 29); // Feb 29, 2024
      
      const english = formatIntl(leapDay, 'long', 'en-US');
      const german = formatIntl(leapDay, 'long', 'de-DE');
      
      expect(english).toContain('February');
      expect(german).toContain('Februar');
    });
  });

  describe('Parse Any Format Edge Cases', () => {
    test('should handle empty and whitespace strings', () => {
      expect(parseAnyFormat('')).toBeNull();
      expect(parseAnyFormat('   ')).toBeNull();
      expect(parseAnyFormat('\t\n\r')).toBeNull();
    });

    test('should handle very long strings', () => {
      const longString = 'a'.repeat(1000);
      expect(parseAnyFormat(longString)).toBeNull();
    });

    test('should handle strings with special characters', () => {
      const specialChars = [
        '2024-01-15T12:30:45Z🎉',
        '2024-01-15T12:30:45Z\0',
        '2024-01-15T12:30:45Z\u0000',
        '2024-01-15T12:30:45Z\uFFFD'
      ];
      
      specialChars.forEach(str => {
        const result = parseAnyFormat(str);
        expect(result).toBeNull();
      });
    });

    test('should handle ambiguous date formats', () => {
      // These could be interpreted multiple ways
      const ambiguousDates = [
        '01/02/2024',  // Jan 2 or Feb 1?
        '1/2/24',      // Jan 2 or Feb 1? 2024 or 1924?
        '2024/1/2',    // Unusual format
        '2024.01.02',  // Dot separator
        '2024 01 02'   // Space separator
      ];
      
      ambiguousDates.forEach(dateStr => {
        const result = parseAnyFormat(dateStr);
        // Should either parse successfully or return null consistently
        expect(result === null || result instanceof DateTime).toBe(true);
      });
    });

    test('should handle mixed format strings', () => {
      const mixedFormats = [
        '2024-01-15 and some text',
        'Date: 2024-01-15T12:30:45Z',
        '2024-01-15T12:30:45Z (UTC)',
        'The date is 2024-01-15',
        'prefix 2024-01-15 suffix'
      ];
      
      mixedFormats.forEach(str => {
        const result = parseAnyFormat(str);
        expect(result).toBeNull(); // Should not parse mixed content
      });
    });

    test('should handle numeric edge cases', () => {
      const numericEdgeCases = [
        '0',
        '1',
        '123456789',
        '1.5',
        'NaN',
        'Infinity',
        '-Infinity'
      ];
      
      numericEdgeCases.forEach(str => {
        const result = parseAnyFormat(str);
        expect(result).toBeNull();
      });
    });

    test('should handle all supported formats consistently', () => {
      const testDate = new Date(2024, 0, 15, 12, 30, 45);
      
      // Test round-trip for all formats
      const isoString = testDate.toISOString();
      const rfc7231String = formatRFC7231(testDate);
      const rfc3339String = formatRFC3339(testDate);
      const iso9075String = formatISO9075(testDate);
      
      const formats = [isoString, rfc7231String, rfc3339String, iso9075String];
      
      formats.forEach(formatStr => {
        const parsed = parseAnyFormat(formatStr);
        expect(parsed).not.toBeNull();
        expect(parsed!.getYear()).toBe(2024);
      });
    });
  });

  describe('Cross-Feature Integration Edge Cases', () => {
    test('should handle nearest weekday with parsed dates', () => {
      const parsedDate = parseRFC3339('2024-01-15T12:30:45Z');
      expect(parsedDate).not.toBeNull();
      
      const nearestSunday = parsedDate!.nearestWeekday('sunday');
      expect(nearestSunday.getDay()).toBe(0);
    });

    test('should handle interval operations with formatted dates', () => {
      const start = parseISO9075('2024-01-15 09:00:00');
      const end = parseISO9075('2024-01-15 17:00:00');
      
      expect(start).not.toBeNull();
      expect(end).not.toBeNull();
      
      const interval = Interval.fromDateTimes(start!, end!);
      expect(interval.length(TimeUnits.Hours)).toBe(8);
      
      const formatted = interval.format('HH:mm');
      expect(formatted).toMatch(/\d{2}:\d{2} → \d{2}:\d{2}/);
    });

    test('should handle year boundaries across all features', () => {
      const dec31 = DateTime.from('2023-12-31T23:59:59')!;
      const jan1 = DateTime.from('2024-01-01T00:00:01')!;
      
      // Nearest weekday across year boundary
      const nearestMonday = dec31.nearestWeekday('monday');
      expect(nearestMonday.getYear()).toBe(2024);
      
      // Interval across year boundary
      const yearBoundaryInterval = Interval.fromDateTimes(dec31, jan1);
      expect(yearBoundaryInterval.length(TimeUnits.Seconds)).toBe(2);
      
      // Format across year boundary
      const rfc3339 = dec31.toRFC3339();
      const parsed = parseRFC3339(rfc3339);
      expect(parsed).not.toBeNull();
      // When parsed from RFC3339, it becomes UTC and may shift to next year due to timezone offset
      expect(parsed!.getYear()).toBe(2024);
    });

    test('should handle DST transitions', () => {
      // Note: DST behavior depends on system timezone
      // Test with a known DST transition date
      const dstDate = DateTime.from('2024-03-10T02:00:00')!; // Spring forward in US
      
      const formatted = dstDate.toRFC3339();
      const parsed = parseRFC3339(formatted);
      expect(parsed).not.toBeNull();
      
      const nearestSunday = dstDate.nearestWeekday('sunday');
      expect(nearestSunday.getDay()).toBe(0);
    });
  });
}); 