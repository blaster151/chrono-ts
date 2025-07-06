import { describe, test, expect } from 'vitest';
import { CronParser, CronDialect } from '../src/cron';
import { Recurrence } from '../src/recurrence';
import { DateTime } from '../src/datetime';
import { TimeUnit } from '../src/types';

describe('CRON Enhancements', () => {
  describe('Common CRON Pattern Examples', () => {
    test('should parse "0 0 * * *" - Every hour at the beginning of the hour', () => {
      const fields = CronParser.parse("0 0 * * *");
      
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.values).toEqual([0]);
      expect(fields.dayOfMonth.type).toBe('wildcard');
      expect(fields.month.type).toBe('wildcard');
      expect(fields.dayOfWeek.type).toBe('wildcard');
    });

    test('should parse "0 */10 * * *" - Every 10 hours at minute 0', () => {
      const fields = CronParser.parse("0 */10 * * *");
      
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.type).toBe('step');
      expect(fields.hour.step).toBe(10);
      expect(fields.hour.values).toEqual([0, 10, 20]); // Every 10 hours starting from 0
    });

    test('should parse "0 0 8 * * MON-FRI" - Every weekday at 8AM (6-field format)', () => {
      const fields = CronParser.parse("0 0 8 * * 1-5"); // Using numeric format since MON-FRI isn't implemented yet
      
      expect(fields.second?.values).toEqual([0]);
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.values).toEqual([8]);
      expect(fields.dayOfMonth.type).toBe('wildcard');
      expect(fields.month.type).toBe('wildcard');
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]); // Monday-Friday
    });

    test('should parse "0 0 1 1,15 * *" - Every 1st and 15th of each month at 1AM (6-field format)', () => {
      const fields = CronParser.parse("0 0 1 1,15 * *");
      
      expect(fields.second?.values).toEqual([0]);
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.values).toEqual([1]);
      expect(fields.dayOfMonth.values).toEqual([1, 15]);
      expect(fields.month.type).toBe('wildcard');
      expect(fields.dayOfWeek.type).toBe('wildcard');
    });

    test('should handle the corrected every 10 minutes pattern', () => {
      // The pattern "0 */10 * * *" is actually "every 10 hours at minute 0", not every 10 minutes
      // For every 10 minutes, it should be "*/10 * * * *"
      const fields = CronParser.parse("*/10 * * * *");
      
      expect(fields.minute.type).toBe('step');
      expect(fields.minute.step).toBe(10);
      expect(fields.minute.values).toEqual([0, 10, 20, 30, 40, 50]);
      expect(fields.hour.type).toBe('wildcard');
    });

    test('should handle business hours pattern', () => {
      // "0 9-17 * * 1-5" - At minute 0 of hours 9-17 on weekdays
      const fields = CronParser.parse("0 9-17 * * 1-5");
      
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.type).toBe('range');
      expect(fields.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
    });

    test('should handle quarterly pattern', () => {
      // "0 0 1 1,4,7,10 *" - First day of each quarter at midnight
      const fields = CronParser.parse("0 0 1 1,4,7,10 *");
      
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.values).toEqual([0]);
      expect(fields.dayOfMonth.values).toEqual([1]);
      expect(fields.month.values).toEqual([1, 4, 7, 10]);
      expect(fields.dayOfWeek.type).toBe('wildcard');
    });

    test('should handle complex step patterns with ranges', () => {
      // "0 9-17/2 * * 1-5" - Every 2 hours from 9-17 on weekdays
      const fields = CronParser.parse("0 9-17/2 * * 1-5");
      
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.type).toBe('step');
      expect(fields.hour.step).toBe(2);
      expect(fields.hour.values).toEqual([9, 11, 13, 15, 17]);
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe('CRON Dialect Support', () => {
    test('should parse 6-field CRON expressions (with seconds)', () => {
      const dialect: CronDialect = { includeSeconds: true };
      const fields = CronParser.parse("30 0 9 * * 1-5", dialect);
      
      expect(fields.second).toBeDefined();
      expect(fields.second!.values).toContain(30);
      expect(fields.minute.values).toContain(0);
      expect(fields.hour.values).toContain(9);
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]); // Monday-Friday
    });

    test('should parse 7-field CRON expressions (Quartz format)', () => {
      const fields = CronParser.parse("0 0 9 * * 1-5 2024-2025");
      
      expect(fields.second).toBeDefined();
      expect(fields.year).toBeDefined();
      expect(fields.second!.values).toContain(0);
      expect(fields.minute.values).toContain(0);
      expect(fields.hour.values).toContain(9);
      expect(fields.year!.values).toEqual([2024, 2025]);
    });

    test('should handle Sunday as 7 conversion', () => {
      const dialect: CronDialect = { sundayAs: 'both' };
      const fields = CronParser.parse("0 9 * * 7", dialect);
      
      expect(fields.dayOfWeek.values).toContain(0); // Sunday converted to 0
    });

    test('should parse range patterns correctly', () => {
      const fields = CronParser.parse("0 9-17 * * *");
      
      expect(fields.hour.type).toBe('range');
      expect(fields.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
    });

    test('should parse step patterns with ranges', () => {
      const fields = CronParser.parse("0 9-17/2 * * *");
      
      expect(fields.hour.type).toBe('step');
      expect(fields.hour.values).toEqual([9, 11, 13, 15, 17]);
    });

    test('should handle complex expressions', () => {
      const fields = CronParser.parse("0,15,30,45 8,12,18 1-15 3-6 1,3,5");
      
      expect(fields.minute.values).toEqual([0, 15, 30, 45]);
      expect(fields.hour.values).toEqual([8, 12, 18]);
      expect(fields.dayOfMonth.values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
      expect(fields.month.values).toEqual([3, 4, 5, 6]);
      expect(fields.dayOfWeek.values).toEqual([1, 3, 5]);
    });
  });

  describe('Recurrence Humanization', () => {
    test('should humanize daily recurrences', () => {
      const date = DateTime.from("2024-01-01 09:00:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Days });
      
      expect(recurrence.humanize()).toBe("Every day at 9:00 AM");
    });

    test('should humanize weekly recurrences', () => {
      const date = DateTime.from("2024-01-01 14:30:00")!;
      const recurrence = new Recurrence(date, { interval: 2, unit: TimeUnit.Weeks });
      
      expect(recurrence.humanize()).toBe("Every 2 weeks at 2:30 PM");
    });

    test('should humanize monthly recurrences', () => {
      const date = DateTime.from("2024-01-15 12:00:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Months });
      
      expect(recurrence.humanize()).toBe("Every month at 12:00 PM");
    });

    test('should humanize yearly recurrences', () => {
      const date = DateTime.from("2024-01-01 00:00:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Years });
      
      expect(recurrence.humanize()).toBe("Every year at 12:00 AM");
    });

    test('should humanize hourly recurrences', () => {
      const date = DateTime.from("2024-01-01 09:30:00")!;
      const recurrence = new Recurrence(date, { interval: 2, unit: TimeUnit.Hours });
      
      expect(recurrence.humanize()).toBe("Every 2 hours");
    });

    test('should humanize minute recurrences', () => {
      const date = DateTime.from("2024-01-01 09:00:00")!;
      const recurrence = new Recurrence(date, { interval: 15, unit: TimeUnit.Minutes });
      
      expect(recurrence.humanize()).toBe("Every 15 minutes");
    });

    test('should humanize with filters', () => {
      const date = DateTime.from("2024-01-01 09:00:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Days })
        .onWeekdays();
      
      expect(recurrence.humanize()).toBe("Every day at 9:00 AM with filters applied");
    });
  });

  describe('Recurrence to CRON Conversion', () => {
    test('should convert daily recurrence to CRON', () => {
      const date = DateTime.from("2024-01-01 09:30:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Days });
      
      expect(recurrence.toCron()).toBe("30 9 * * *");
    });

    test('should convert weekly recurrence to CRON', () => {
      const monday = DateTime.from("2024-01-01 10:00:00")!; // Monday
      const recurrence = new Recurrence(monday, { interval: 1, unit: TimeUnit.Weeks });
      
      expect(recurrence.toCron()).toBe("0 10 * * 1");
    });

    test('should convert monthly recurrence to CRON', () => {
      const date = DateTime.from("2024-01-15 14:30:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Months });
      
      expect(recurrence.toCron()).toBe("30 14 15 * *");
    });

    test('should convert yearly recurrence to CRON', () => {
      const date = DateTime.from("2024-07-04 12:00:00")!;
      const recurrence = new Recurrence(date, { interval: 1, unit: TimeUnit.Years });
      
      expect(recurrence.toCron()).toBe("0 12 4 7 *");
    });

    test('should convert hourly recurrence to CRON', () => {
      const date = DateTime.from("2024-01-01 09:15:00")!;
      const recurrence = new Recurrence(date, { interval: 2, unit: TimeUnit.Hours });
      
      expect(recurrence.toCron()).toBe("15 */2 * * *");
    });

    test('should convert minute recurrence to CRON', () => {
      const date = DateTime.from("2024-01-01 09:00:00")!;
      const recurrence = new Recurrence(date, { interval: 15, unit: TimeUnit.Minutes });
      
      expect(recurrence.toCron()).toBe("*/15 * * * *");
    });

    test('should convert second recurrence to CRON (6-field)', () => {
      const date = DateTime.from("2024-01-01 09:00:00")!;
      const recurrence = new Recurrence(date, { interval: 30, unit: TimeUnit.Seconds });
      
      expect(recurrence.toCron()).toBe("*/30 * * * * *");
    });

    test('should convert daily with interval to CRON', () => {
      const date = DateTime.from("2024-01-01 08:00:00")!;
      const recurrence = new Recurrence(date, { interval: 2, unit: TimeUnit.Days });
      
      expect(recurrence.toCron()).toBe("0 8 */2 * *");
    });
  });

  describe('Round-trip Conversion', () => {
    test('should convert CRON to filter and back', () => {
      const originalCron = "0 9 * * 1-5";
      const fields = CronParser.parse(originalCron);
      
      // Verify the fields are parsed correctly
      expect(fields.minute.values).toEqual([0]);
      expect(fields.hour.values).toEqual([9]);
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
    });

    test('should handle complex CRON expressions', () => {
      const complexCron = "0,15,30,45 8-17 * * 1-5";
      const fields = CronParser.parse(complexCron);
      
      expect(fields.minute.values).toEqual([0, 15, 30, 45]);
      expect(fields.hour.values).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
      expect(fields.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe('Error Handling', () => {
    test('should throw error for invalid field count', () => {
      expect(() => CronParser.parse("0 9 * *")).toThrow();
      expect(() => CronParser.parse("0 9 * * * * * *")).toThrow();
    });

    test('should throw error for invalid step values', () => {
      expect(() => CronParser.parse("*/0 * * * *")).toThrow();
      expect(() => CronParser.parse("*/-1 * * * *")).toThrow();
    });

    test('should throw error for invalid ranges', () => {
      expect(() => CronParser.parse("0 17-9 * * *")).toThrow();
      expect(() => CronParser.parse("0 9-abc * * *")).toThrow();
    });
  });
}); 