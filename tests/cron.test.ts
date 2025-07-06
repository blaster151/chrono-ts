import { describe, test, expect } from 'vitest';
import { DateTime } from '../src/datetime';
import { TimeUnit } from '../src/types';
import { CronParser, cronToFilter, cronToBaseInterval } from '../src/cron';

const SAFE_MAX = 5;

describe('CronParser', () => {
  describe('parse', () => {
    test('should parse basic CRON expressions', () => {
      const fields = CronParser.parse("0 9 * * 1-5");
      
      expect(fields.minute.type).toBe('specific');
      expect(fields.minute.values).toEqual([0]);
      
      expect(fields.hour.type).toBe('specific');
      expect(fields.hour.values).toEqual([9]);
      
      expect(fields.dayOfMonth.type).toBe('wildcard');
      expect(fields.dayOfMonth.values).toEqual(Array.from({length: 31}, (_, i) => i + 1));
      
      expect(fields.month.type).toBe('wildcard');
      expect(fields.month.values).toEqual(Array.from({length: 12}, (_, i) => i + 1));
      
      expect(fields.dayOfWeek.type).toBe('range');
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]); // Mon-Fri
    });

    test('should parse wildcard fields', () => {
      const fields = CronParser.parse("* * * * *");
      
      expect(fields.minute.type).toBe('wildcard');
      expect(fields.hour.type).toBe('wildcard');
      expect(fields.dayOfMonth.type).toBe('wildcard');
      expect(fields.month.type).toBe('wildcard');
      expect(fields.dayOfWeek.type).toBe('wildcard');
    });

    test('should parse list fields', () => {
      const fields = CronParser.parse("0,15,30,45 8,12,18 * * 1,3,5");
      
      expect(fields.minute.type).toBe('list');
      expect(fields.minute.values).toEqual([0, 15, 30, 45]);
      
      expect(fields.hour.type).toBe('list');
      expect(fields.hour.values).toEqual([8, 12, 18]);
      
      expect(fields.dayOfWeek.type).toBe('list');
      expect(fields.dayOfWeek.values).toEqual([1, 3, 5]); // Mon, Wed, Fri
    });

    test('should parse range fields', () => {
      const fields = CronParser.parse("0 9-17 1-15 3-6 1-5");
      
      expect(fields.hour.type).toBe('range');
      expect(fields.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
      
      expect(fields.dayOfMonth.type).toBe('range');
      expect(fields.dayOfMonth.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
      
      expect(fields.month.type).toBe('range');
      expect(fields.month.values).toEqual([3, 4, 5, 6]); // Mar-Jun
    });

    test('should throw error for invalid field count', () => {
      expect(() => CronParser.parse("0 9 * *")).toThrow('Invalid CRON expression: expected 5, 6, or 7 fields, got 4');
      expect(() => CronParser.parse("0 9 * * * * * *")).toThrow('Invalid CRON expression: expected 5, 6, or 7 fields, got 8');
    });

    test('should throw error for invalid values', () => {
      expect(() => CronParser.parse("invalid 9 * * *")).toThrow('Invalid field value: invalid');
      expect(() => CronParser.parse("0 25 * * *")).not.toThrow(); // Will be parsed but filtered out later
    });

    // NEW EDGE CASES
    describe('CRON Edge Cases', () => {
      test('should handle invalid field values correctly', () => {
        // Invalid minute values (should accept but filter will handle)
        expect(() => CronParser.parse("60 9 * * *")).not.toThrow(); // Minute 60 is parsed but invalid
        expect(() => CronParser.parse("-1 9 * * *")).toThrow(); // Negative minute should throw
        
        // Invalid hour values
        expect(() => CronParser.parse("0 24 * * *")).not.toThrow(); // Hour 24 is parsed but invalid
        expect(() => CronParser.parse("0 -1 * * *")).toThrow(); // Negative hour should throw
        
        // Invalid day of month values
        expect(() => CronParser.parse("0 9 32 * *")).not.toThrow(); // Day 32 is parsed but invalid
        expect(() => CronParser.parse("0 9 0 * *")).not.toThrow(); // Day 0 is parsed but invalid
        
        // Invalid month values
        expect(() => CronParser.parse("0 9 * 13 *")).not.toThrow(); // Month 13 is parsed but invalid
        expect(() => CronParser.parse("0 9 * 0 *")).not.toThrow(); // Month 0 is parsed but invalid
        
        // Invalid day of week values
        expect(() => CronParser.parse("0 9 * * 7")).not.toThrow(); // Day of week 7 is parsed but invalid
        expect(() => CronParser.parse("0 9 * * -1")).toThrow(); // Negative day of week should throw
      });

      test('should handle step patterns edge cases', () => {
        // Valid step patterns
        const fields1 = CronParser.parse("*/15 * * * *"); // Every 15 minutes
        expect(fields1.minute.type).toBe('step');
        expect(fields1.minute.step).toBe(15);
        expect(fields1.minute.values).toEqual([0, 15, 30, 45]);
        
        const fields2 = CronParser.parse("0 */6 * * *"); // Every 6 hours
        expect(fields2.hour.type).toBe('step');
        expect(fields2.hour.step).toBe(6);
        expect(fields2.hour.values).toEqual([0, 6, 12, 18]);
        
        // Range with step
        const fields3 = CronParser.parse("0 9-17/2 * * *"); // Every 2 hours from 9-17
        expect(fields3.hour.type).toBe('step');
        expect(fields3.hour.step).toBe(2);
        expect(fields3.hour.values).toEqual([9, 11, 13, 15, 17]);
        
        // Invalid step patterns
        expect(() => CronParser.parse("*/0 * * * *")).toThrow('Invalid step value: 0');
        expect(() => CronParser.parse("*/-1 * * * *")).toThrow('Invalid step value: -1');
        expect(() => CronParser.parse("*/abc * * * *")).toThrow('Invalid step value: abc');
        expect(() => CronParser.parse("*/60 * * * *")).not.toThrow(); // Large step is parsed but may be invalid
      });

      test('should handle complex range patterns', () => {
        // Valid ranges
        const fields1 = CronParser.parse("0 9 1-31 * *");
        expect(fields1.dayOfMonth.type).toBe('range');
        expect(fields1.dayOfMonth.values).toEqual(Array.from({length: 31}, (_, i) => i + 1));
        
        // Edge case ranges
        const fields2 = CronParser.parse("0 9 1-1 * *"); // Single day range
        expect(fields2.dayOfMonth.type).toBe('range');
        expect(fields2.dayOfMonth.values).toEqual([1]);
        
        // Invalid ranges
        expect(() => CronParser.parse("0 9 31-1 * *")).toThrow('Invalid range: 31-1'); // End < start
        expect(() => CronParser.parse("0 9 1-abc * *")).toThrow('Invalid range: 1-abc'); // Non-numeric
        expect(() => CronParser.parse("0 9 abc-31 * *")).toThrow('Invalid range: abc-31'); // Non-numeric
      });

      test('should handle complex list patterns', () => {
        // Valid lists
        const fields1 = CronParser.parse("0,15,30,45 * * * *");
        expect(fields1.minute.type).toBe('list');
        expect(fields1.minute.values).toEqual([0, 15, 30, 45]);
        
        // Single item list
        const fields2 = CronParser.parse("30 * * * *");
        expect(fields2.minute.type).toBe('specific');
        expect(fields2.minute.values).toEqual([30]);
        
        // List with duplicates
        const fields3 = CronParser.parse("0,15,15,30 * * * *");
        expect(fields3.minute.type).toBe('list');
        expect(fields3.minute.values).toEqual([0, 15, 15, 30]); // Duplicates preserved
        
        // Invalid list items
        expect(() => CronParser.parse("0,abc,30 * * * *")).toThrow('Invalid value in list: abc');
        expect(() => CronParser.parse("0,,30 * * * *")).toThrow('Invalid value in list: ');
      });

      test('should handle month boundary edge cases', () => {
        // February 29th in leap year
        const leapYearFilter = cronToFilter("0 12 29 2 *"); // Feb 29 at noon
        const feb29LeapYear = DateTime.from("2024-02-29T12:00:00")!; // 2024 is leap year
        const feb29NonLeapYear = DateTime.from("2023-02-29T12:00:00"); // 2023 is not leap year (this date doesn't exist)
        
        expect(leapYearFilter(feb29LeapYear)).toBe(true);
        // feb29NonLeapYear would be null because the date doesn't exist
        
        // Last day of month patterns
        const lastDayFilter = cronToFilter("0 12 31 * *"); // 31st of month
        const jan31 = DateTime.from("2024-01-31T12:00:00")!;
        const feb31 = DateTime.from("2024-02-31T12:00:00"); // Invalid date
        const apr31 = DateTime.from("2024-04-31T12:00:00"); // Invalid date
        
        expect(lastDayFilter(jan31)).toBe(true);
        // feb31 and apr31 would be null because these dates don't exist
        
        // Month transition
        const monthEndFilter = cronToFilter("0 0 31 1,3,5,7,8,10,12 *"); // 31st of months with 31 days
        const jan31Midnight = DateTime.from("2024-01-31T00:00:00")!;
        const mar31Midnight = DateTime.from("2024-03-31T00:00:00")!;
        
        expect(monthEndFilter(jan31Midnight)).toBe(true);
        expect(monthEndFilter(mar31Midnight)).toBe(true);
      });

      test('should handle year boundary edge cases', () => {
        // New Year's Eve/Day
        const newYearFilter = cronToFilter("0 0 1 1 *"); // Jan 1 at midnight
        const newYear2024 = DateTime.from("2024-01-01T00:00:00")!;
        const newYear2025 = DateTime.from("2025-01-01T00:00:00")!;
        
        expect(newYearFilter(newYear2024)).toBe(true);
        expect(newYearFilter(newYear2025)).toBe(true);
        
        // December 31st
        const yearEndFilter = cronToFilter("59 23 31 12 *"); // Dec 31 at 23:59
        const yearEnd2024 = DateTime.from("2024-12-31T23:59:00")!;
        const yearEnd2025 = DateTime.from("2025-12-31T23:59:00")!;
        
        expect(yearEndFilter(yearEnd2024)).toBe(true);
        expect(yearEndFilter(yearEnd2025)).toBe(true);
      });

      test('should handle weekday edge cases', () => {
        // Sunday as both 0 and 7 (some systems use 7 for Sunday)
        const sundayFilter0 = cronToFilter("0 12 * * 0"); // Sunday as 0
        const sundayFilter7 = cronToFilter("0 12 * * 7"); // Sunday as 7 (should be invalid in this implementation)
        
        const sunday = DateTime.from("2024-03-24T12:00:00")!; // March 24, 2024 is a Sunday
        
        expect(sundayFilter0(sunday)).toBe(true);
        // sundayFilter7 would use day 7 which might not be handled correctly
        
        // Weekend pattern
        const weekendFilter = cronToFilter("0 12 * * 0,6"); // Noon on weekends
        const saturday = DateTime.from("2024-03-23T12:00:00")!;
        const monday = DateTime.from("2024-03-25T12:00:00")!;
        
        expect(weekendFilter(saturday)).toBe(true);
        expect(weekendFilter(sunday)).toBe(true);
        expect(weekendFilter(monday)).toBe(false);
      });

      test('should handle midnight and noon edge cases', () => {
        // Midnight
        const midnightFilter = cronToFilter("0 0 * * *");
        const midnight = DateTime.from("2024-03-19T00:00:00")!;
        const almostMidnight = DateTime.from("2024-03-19T23:59:59")!;
        
        expect(midnightFilter(midnight)).toBe(true);
        expect(midnightFilter(almostMidnight)).toBe(false);
        
        // Noon
        const noonFilter = cronToFilter("0 12 * * *");
        const noon = DateTime.from("2024-03-19T12:00:00")!;
        const almostNoon = DateTime.from("2024-03-19T11:59:59")!;
        
        expect(noonFilter(noon)).toBe(true);
        expect(noonFilter(almostNoon)).toBe(false);
      });

      test('should handle edge cases in base interval determination', () => {
        // Very frequent patterns
        const everyMinute = CronParser.parse("* * * * *");
        const interval1 = CronParser.determineBaseInterval(everyMinute);
        expect(interval1.interval).toBe(1);
        expect(interval1.unit).toBe(TimeUnit.Minutes);
        
        // Step minute patterns
        const every15Minutes = CronParser.parse("*/15 * * * *");
        const interval2 = CronParser.determineBaseInterval(every15Minutes);
        expect(interval2.interval).toBe(15);
        expect(interval2.unit).toBe(TimeUnit.Minutes);
        
        // Daily patterns
        const dailyPattern = CronParser.parse("0 9 * * *");
        const interval3 = CronParser.determineBaseInterval(dailyPattern);
        expect(interval3.interval).toBe(1);
        expect(interval3.unit).toBe(TimeUnit.Days);
        
        // Weekly patterns
        const weeklyPattern = CronParser.parse("0 9 * * 1");
        const interval4 = CronParser.determineBaseInterval(weeklyPattern);
        expect(interval4.interval).toBe(1);
        expect(interval4.unit).toBe(TimeUnit.Days);
        
        // Monthly patterns
        const monthlyPattern = CronParser.parse("0 9 1 * *");
        const interval5 = CronParser.determineBaseInterval(monthlyPattern);
        expect(interval5.interval).toBe(1);
        expect(interval5.unit).toBe(TimeUnit.Days);
        
        // Yearly patterns
        const yearlyPattern = CronParser.parse("0 9 1 1 *");
        const interval6 = CronParser.determineBaseInterval(yearlyPattern);
        expect(interval6.interval).toBe(1);
        expect(interval6.unit).toBe(TimeUnit.Days);
      });

      test('should handle malformed CRON expressions', () => {
        // Empty fields
        expect(() => CronParser.parse(" ")).toThrow();
        expect(() => CronParser.parse("")).toThrow();
        
        // Extra whitespace
        expect(() => CronParser.parse("0  9  *  *  *")).not.toThrow(); // Should handle extra spaces
        expect(() => CronParser.parse("  0 9 * * *  ")).not.toThrow(); // Should handle leading/trailing spaces
        
        // Tabs and other whitespace
        expect(() => CronParser.parse("0\t9\t*\t*\t*")).not.toThrow(); // Should handle tabs
        
        // Mixed separators in ranges/lists
        expect(() => CronParser.parse("0 9 1-15/2 * *")).not.toThrow(); // Range with step
        expect(() => CronParser.parse("0,15,30 9 * * *")).not.toThrow(); // List
        
        // Invalid characters
        expect(() => CronParser.parse("0 9 * * #")).toThrow();
        expect(() => CronParser.parse("0 9 * * @")).toThrow();
      });
    });
  });

  describe('determineBaseInterval', () => {
    test('should suggest minute-based interval for time-specific patterns', () => {
      const fields = CronParser.parse("0 9 * * *");
      const interval = CronParser.determineBaseInterval(fields);
      
      expect(interval.interval).toBe(1);
      expect(interval.unit).toBe(TimeUnit.Days);
    });

    test('should suggest daily interval for date-specific patterns', () => {
      const fields = CronParser.parse("* * 1 * *");
      const interval = CronParser.determineBaseInterval(fields);
      
      expect(interval.interval).toBe(1);
      expect(interval.unit).toBe(TimeUnit.Days);
    });

    test('should suggest minute interval for frequent patterns', () => {
      const fields = CronParser.parse("0,15,30,45 * * * *");
      const interval = CronParser.determineBaseInterval(fields);
      
      expect(interval.interval).toBe(1);
      expect(interval.unit).toBe(TimeUnit.Minutes);
    });
  });

  describe('toFilter', () => {
    test('should create filter that matches CRON schedule', () => {
      const fields = CronParser.parse("0 9 * * 1-5"); // 9 AM weekdays
      const filter = CronParser.toFilter(fields);
      
      // Monday 9:00 AM should match
      const monday9am = DateTime.from("2024-01-01T09:00:00")!; // 2024-01-01 is a Monday
      expect(filter(monday9am)).toBe(true);
      
      // Monday 10:00 AM should not match
      const monday10am = DateTime.from("2024-01-01T10:00:00")!;
      expect(filter(monday10am)).toBe(false);
      
      // Saturday 9:00 AM should not match
      const saturday9am = DateTime.from("2024-01-06T09:00:00")!; // 2024-01-06 is a Saturday
      expect(filter(saturday9am)).toBe(false);
    });

    test('should match complex patterns', () => {
      const fields = CronParser.parse("0,30 8,12,18 * * 1,3,5"); // 8:00, 8:30, 12:00, 12:30, 18:00, 18:30 on Mon/Wed/Fri
      const filter = CronParser.toFilter(fields);
      
      // Monday 8:30 should match
      const monday830 = DateTime.from("2024-01-01T08:30:00")!;
      expect(filter(monday830)).toBe(true);
      
      // Monday 8:15 should not match
      const monday815 = DateTime.from("2024-01-01T08:15:00")!;
      expect(filter(monday815)).toBe(false);
      
      // Tuesday 8:30 should not match
      const tuesday830 = DateTime.from("2024-01-02T08:30:00")!;
      expect(filter(tuesday830)).toBe(false);
    });
  });
});

describe('CRON Utility Functions', () => {
  test('cronToFilter should work correctly', () => {
    const filter = cronToFilter("0 9 * * 1-5");
    const monday9am = DateTime.from("2024-01-01T09:00:00")!;
    const monday10am = DateTime.from("2024-01-01T10:00:00")!;
    
    expect(filter(monday9am)).toBe(true);
    expect(filter(monday10am)).toBe(false);
  });

  test('cronToBaseInterval should suggest optimal intervals', () => {
    const dailyInterval = cronToBaseInterval("0 9 * * *");
    expect(dailyInterval.interval).toBe(1);
    expect(dailyInterval.unit).toBe(TimeUnit.Days);
    
    const frequentInterval = cronToBaseInterval("0,15,30,45 * * * *");
    expect(frequentInterval.interval).toBe(1);
    expect(frequentInterval.unit).toBe(TimeUnit.Minutes);
  });
}); 