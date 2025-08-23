import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit, WeekDay } from "../src/types";
import { Recurrence } from "../src/recurrence";

describe("Chronos Nth Weekday Recurrence", () => {
  describe("First Monday of month", () => {
    test("should return first Mondays of consecutive months", () => {
      // First Mondays
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(1, WeekDay.Monday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Assert the first date is "2024-01-01" (Monday), second is "2024-02-05", third is "2024-03-04"
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-01");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-05");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-04");
        
        // Verify all are Mondays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Monday);
        });
      }
    });
  });

  describe("Third Friday of month", () => {
    test("should return third Fridays of consecutive months", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(3, WeekDay.Friday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Assert dates match 3rd Fridays for Jan, Feb, Mar
        // Use .format("YYYY-MM-DD") for assertion clarity
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-19"); // 3rd Friday of January
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-16"); // 3rd Friday of February
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-15"); // 3rd Friday of March
        
        // Verify all are Fridays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Friday);
        });
      }
    });
  });

  describe("Second Tuesday of month", () => {
    test("should return second Tuesdays of consecutive months", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(2, WeekDay.Tuesday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Second Tuesdays: Jan 9, Feb 13, Mar 12
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-09");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-13");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-12");
        
        // Verify all are Tuesdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Tuesday);
        });
      }
    });
  });

  describe("Fourth Thursday of month", () => {
    test("should return fourth Thursdays of consecutive months", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(4, WeekDay.Thursday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Fourth Thursdays: Jan 25, Feb 22, Mar 28
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-25");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-22");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-28");
        
        // Verify all are Thursdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Thursday);
        });
      }
    });
  });

  describe("Fifth Sunday of month", () => {
    test("should return fifth Sundays when they exist", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(5, WeekDay.Sunday).times(6).get();
        
        // Not all months have 5 Sundays, so we might get fewer results
        expect(result.length).toBeGreaterThan(0);
        
        // Verify all are Sundays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Sunday);
        });
        
        // Check that the dates are actually the 5th Sunday of their respective months
        result.forEach(date => {
          const firstOfMonth = date.startOf('month');
          const firstDayOfWeek = firstOfMonth.getDay();
          
          // Calculate days to add to get to the 5th Sunday
          let daysToAdd = WeekDay.Sunday - firstDayOfWeek;
          if (daysToAdd < 0) {
            daysToAdd += 7;
          }
          daysToAdd += 4 * 7; // Add 4 weeks to get to 5th occurrence (0-indexed: 0,1,2,3,4 = 5th)
          // March 1, 2024 is Friday (5), so first Sunday is March 3, 5th Sunday is March 31
          
          const expectedDate = firstOfMonth.add(daysToAdd, TimeUnit.Days);
          
          // The calculated date should match our result
          // Note: March 2024 has 5 Sundays: 3, 10, 17, 24, 31
          // The expectedDate calculation should match our result
          expect(date.format("YYYY-MM-DD")).toBe(expectedDate.format("YYYY-MM-DD"));
        });
      }
    });
  });

  describe("Reject invalid nth inputs", () => {
    test("should throw error for invalid nth values", () => {
      // Invalid nth values should fail
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        
        // Expect onNthWeekdayOfMonth(0, WeekDay.Monday) to throw
        expect(() => {
          recurrence.onNthWeekdayOfMonth(0, WeekDay.Monday);
        }).toThrow("Invalid nth value: 0. Must be between 1 and 5.");
        
        // Expect onNthWeekdayOfMonth(6, WeekDay.Monday) to throw
        expect(() => {
          recurrence.onNthWeekdayOfMonth(6, WeekDay.Monday);
        }).toThrow("Invalid nth value: 6. Must be between 1 and 5.");
        
        // Test negative values
        expect(() => {
          recurrence.onNthWeekdayOfMonth(-1, WeekDay.Monday);
        }).toThrow("Invalid nth value: -1. Must be between 1 and 5.");
        
        // Test very large values
        expect(() => {
          recurrence.onNthWeekdayOfMonth(10, WeekDay.Monday);
        }).toThrow("Invalid nth value: 10. Must be between 1 and 5.");
      }
    });
  });

  describe("Different start dates", () => {
    test("should work correctly with different start dates", () => {
      // Test with a start date that's not the first of the month
      const startDate = DateTime.from("2024-01-15");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onNthWeekdayOfMonth(1, WeekDay.Monday).times(2).get();
        
        expect(result).toHaveLength(2);
        
        // Should still get the first Monday of each month, regardless of start date
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-02-05"); // First Monday of February
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-03-04"); // First Monday of March
        
        // Verify all are Mondays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Monday);
        });
      }
    });
  });

  describe("Monthly recurrence with nth weekday", () => {
    test("should work with monthly recurrence unit", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Months });
        const result = recurrence.onNthWeekdayOfMonth(2, WeekDay.Wednesday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Second Wednesdays: Jan 10, Feb 14, Mar 13
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-10");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-14");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-13");
        
        // Verify all are Wednesdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Wednesday);
        });
      }
    });
  });
});
