import { describe, test, expect } from "vitest";
import { isValidDate, parseDate, cloneDate, getDaysInQuarter, daysToWeeks, getWeeksInMonth, isWithinInterval } from "../src/utils";

describe("Utils", () => {
  test("should correctly validate a date", () => {
    expect(isValidDate("2025-03-19")).toBe(true);
    expect(isValidDate("invalid date")).toBe(false);
    expect(isValidDate(1732166400000)).toBe(true); // Timestamp
  });

  test("should return false for invalid date types", () => {
    expect(isValidDate(null)).toBe(false);
    expect(isValidDate(undefined)).toBe(false);
    expect(isValidDate({})).toBe(false);
  });

  // NEW EDGE CASES
  describe("Edge Cases for isValidDate", () => {
    test("should handle extreme timestamp values", () => {
      // Very large positive timestamp (year 2285)
      expect(isValidDate(9999999999999)).toBe(true);
      
      // Very large negative timestamp (before epoch)
      expect(isValidDate(-9999999999999)).toBe(true);
      
      // JavaScript Date's maximum value
      expect(isValidDate(8640000000000000)).toBe(true);
      
      // Beyond JavaScript Date's maximum value
      expect(isValidDate(8640000000000001)).toBe(false);
      
      // JavaScript Date's minimum value
      expect(isValidDate(-8640000000000000)).toBe(true);
      
      // Beyond JavaScript Date's minimum value
      expect(isValidDate(-8640000000000001)).toBe(false);
    });

    test("should handle Invalid Date objects", () => {
      const invalidDate = new Date("not a date");
      expect(isValidDate(invalidDate)).toBe(false);
      
      const validDate = new Date("2024-03-19");
      expect(isValidDate(validDate)).toBe(true);
      
      // Manually created invalid date
      const manualInvalidDate = new Date(NaN);
      expect(isValidDate(manualInvalidDate)).toBe(false);
    });

    test("should handle edge case date strings", () => {
      // Valid but unusual formats
      expect(isValidDate("2024-02-29")).toBe(true); // Leap year
      expect(isValidDate("2023-02-29")).toBe(false); // Non-leap year
      
      // Invalid dates that look valid
      expect(isValidDate("2024-02-30")).toBe(false); // Feb 30 doesn't exist
      expect(isValidDate("2024-04-31")).toBe(false); // April only has 30 days
      expect(isValidDate("2024-13-01")).toBe(false); // Month 13 doesn't exist
      expect(isValidDate("2024-00-01")).toBe(false); // Month 0 doesn't exist
      expect(isValidDate("2024-01-00")).toBe(false); // Day 0 doesn't exist
      expect(isValidDate("2024-01-32")).toBe(false); // January only has 31 days
      
      // Edge cases around century leap years
      expect(isValidDate("1900-02-29")).toBe(false); // 1900 is not a leap year
      expect(isValidDate("2000-02-29")).toBe(true);  // 2000 is a leap year
      expect(isValidDate("2100-02-29")).toBe(false); // 2100 is not a leap year
      
      // Very far future/past dates
      expect(isValidDate("9999-12-31")).toBe(true);
      expect(isValidDate("0001-01-01")).toBe(true);
      expect(isValidDate("10000-01-01")).toBe(false); // Beyond JS Date range
      
      // Malformed strings
      expect(isValidDate("")).toBe(false);
      expect(isValidDate(" ")).toBe(false);
      expect(isValidDate("2024")).toBe(false); // Just year
      expect(isValidDate("2024-02")).toBe(false); // Just year-month
      expect(isValidDate("2024-2-29")).toBe(true); // Single digit month is OK
      expect(isValidDate("2024-02-9")).toBe(true); // Single digit day is OK
      
      // Invalid separators
      expect(isValidDate("2024/02/29")).toBe(true); // Slash separators work
      expect(isValidDate("2024.02.29")).toBe(true); // Dot separators work
      expect(isValidDate("2024 02 29")).toBe(false); // Space separators don't work for this format
    });

    test("should handle special JavaScript values", () => {
      expect(isValidDate(Infinity)).toBe(false);
      expect(isValidDate(-Infinity)).toBe(false);
      expect(isValidDate(NaN)).toBe(false);
      
      // Zero is a valid timestamp (Unix epoch)
      expect(isValidDate(0)).toBe(true);
      
      // Boolean values should be false
      expect(isValidDate(true)).toBe(false);
      expect(isValidDate(false)).toBe(false);
      
      // Arrays and objects should be false
      expect(isValidDate([])).toBe(false);
      expect(isValidDate([2024, 2, 29])).toBe(false);
      expect(isValidDate({year: 2024, month: 2, day: 29})).toBe(false);
      
      // Functions should be false
      expect(isValidDate(() => new Date())).toBe(false);
    });

    test("should handle floating point timestamps", () => {
      // Floating point timestamp should be valid
      expect(isValidDate(1732166400000.5)).toBe(true);
      
      // Very small floating point should be valid
      expect(isValidDate(0.1)).toBe(true);
      expect(isValidDate(-0.1)).toBe(true);
      
      // Large floating point within range should be valid
      expect(isValidDate(8640000000000000.0)).toBe(true);
    });

    test("should handle string edge cases with time components", () => {
      // Valid ISO strings
      expect(isValidDate("2024-02-29T12:34:56Z")).toBe(true);
      expect(isValidDate("2024-02-29T12:34:56.123Z")).toBe(true);
      expect(isValidDate("2024-02-29T12:34:56+05:30")).toBe(true);
      
      // Invalid time components
      expect(isValidDate("2024-02-29T25:00:00Z")).toBe(false); // Hour 25
      expect(isValidDate("2024-02-29T12:60:00Z")).toBe(false); // Minute 60
      expect(isValidDate("2024-02-29T12:34:60Z")).toBe(false); // Second 60
      
      // Malformed timezone offsets
      expect(isValidDate("2024-02-29T12:34:56+25:00")).toBe(false); // Invalid timezone offset
      expect(isValidDate("2024-02-29T12:34:56+12:70")).toBe(false); // Invalid timezone minutes
    });
  });

  describe('parseDate', () => {
    test('should parse valid date strings', () => {
      const result = parseDate('2023-01-01');
      expect(result).toBeInstanceOf(Date);
      expect(result!.getFullYear()).toBe(2023);
    });

    test('should return null for invalid date strings', () => {
      expect(parseDate('invalid')).toBeNull();
    });
  });

  describe('cloneDate', () => {
    test('should create a new Date instance with the same time', () => {
      const original = new Date('2023-01-01');
      const cloned = cloneDate(original);
      
      expect(cloned).not.toBe(original);
      expect(cloned.getTime()).toBe(original.getTime());
    });

    test('should ensure immutability', () => {
      const original = new Date('2023-01-01');
      const cloned = cloneDate(original);
      
      cloned.setFullYear(2024);
      expect(original.getFullYear()).toBe(2023);
      expect(cloned.getFullYear()).toBe(2024);
    });
  });

  describe('getDaysInQuarter', () => {
    test('should return correct days for Q1 in non-leap year', () => {
      const date = new Date('2023-02-15'); // Q1 2023
      expect(getDaysInQuarter(date)).toBe(90); // 31 + 28 + 31
    });

    test('should return correct days for Q1 in leap year', () => {
      const date = new Date('2024-02-15'); // Q1 2024 (leap year)
      expect(getDaysInQuarter(date)).toBe(91); // 31 + 29 + 31
    });

    test('should return correct days for Q2', () => {
      const date = new Date('2023-05-15'); // Q2
      expect(getDaysInQuarter(date)).toBe(91); // 30 + 31 + 30
    });

    test('should return correct days for Q3', () => {
      const date = new Date('2023-08-15'); // Q3
      expect(getDaysInQuarter(date)).toBe(92); // 31 + 31 + 30
    });

    test('should return correct days for Q4', () => {
      const date = new Date('2023-11-15'); // Q4
      expect(getDaysInQuarter(date)).toBe(92); // 31 + 30 + 31
    });
  });

  describe('daysToWeeks', () => {
    test('should convert days to weeks with default rounding', () => {
      expect(daysToWeeks(7)).toBe(1);
      expect(daysToWeeks(14)).toBe(2);
      expect(daysToWeeks(10)).toBe(1.43); // rounded to 2 decimal places
    });

    test('should handle floor rounding', () => {
      expect(daysToWeeks(10, 'floor')).toBe(1);
      expect(daysToWeeks(13, 'floor')).toBe(1);
    });

    test('should handle ceil rounding', () => {
      expect(daysToWeeks(8, 'ceil')).toBe(2);
      expect(daysToWeeks(7, 'ceil')).toBe(1);
    });

    test('should handle exact weeks', () => {
      expect(daysToWeeks(21)).toBe(3);
      expect(daysToWeeks(28)).toBe(4);
    });
  });

  describe('getWeeksInMonth', () => {
    test('should handle December 2024 correctly (the reported bug)', () => {
      const date = new Date('2024-12-01');
      // Week starts on Monday (1)
      expect(getWeeksInMonth(date, { weekStartsOn: 1 })).toBe(6);
      // Week starts on Sunday (0) 
      expect(getWeeksInMonth(date, { weekStartsOn: 0 })).toBe(5);
    });

    test('should handle various months correctly', () => {
      // February 2024 (leap year)
      const feb2024 = new Date('2024-02-01');
      expect(getWeeksInMonth(feb2024, { weekStartsOn: 1 })).toBe(5);
      
      // February 2023 (non-leap year)
      const feb2023 = new Date('2023-02-01');
      expect(getWeeksInMonth(feb2023, { weekStartsOn: 1 })).toBe(5);
      
      // January 2024
      const jan2024 = new Date('2024-01-01');
      expect(getWeeksInMonth(jan2024, { weekStartsOn: 1 })).toBe(5);
    });

    test('should default to Monday as week start', () => {
      const date = new Date('2024-12-01');
      expect(getWeeksInMonth(date)).toBe(6);
      expect(getWeeksInMonth(date, { weekStartsOn: 1 })).toBe(6);
    });
  });

  describe('isWithinInterval', () => {
    test('should return true for dates within interval', () => {
      const start = new Date('2023-01-01');
      const end = new Date('2023-01-31');
      const middle = new Date('2023-01-15');
      
      expect(isWithinInterval(middle, { start, end })).toBe(true);
    });

    test('should return true for dates on interval boundaries', () => {
      const start = new Date('2023-01-01');
      const end = new Date('2023-01-31');
      
      expect(isWithinInterval(start, { start, end })).toBe(true);
      expect(isWithinInterval(end, { start, end })).toBe(true);
    });

    test('should return false for dates outside interval', () => {
      const start = new Date('2023-01-01');
      const end = new Date('2023-01-31');
      const before = new Date('2022-12-31');
      const after = new Date('2023-02-01');
      
      expect(isWithinInterval(before, { start, end })).toBe(false);
      expect(isWithinInterval(after, { start, end })).toBe(false);
    });
  });
});
