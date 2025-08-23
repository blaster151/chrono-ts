import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit, WeekDay } from "../src/types";
import { Recurrence } from "../src/recurrence";

describe("Chronos Last Weekday Recurrence", () => {
  describe("Last Friday of month", () => {
    test("should return last Fridays of consecutive months", () => {
      // Should find last Fridays of each month
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Friday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Assert first date is "2024-01-26", second date is "2024-02-23", third date is "2024-03-29"
        // Use .format("YYYY-MM-DD") in assertions
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-26");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-23");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-29");
        
        // Verify all are Fridays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Friday);
        });
      }
    });
  });

  describe("Last Monday of month", () => {
    test("should return last Mondays of consecutive months", () => {
      // Last Mondays of each month
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Monday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Assert "2024-01-29", "2024-02-26", "2024-03-25"
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-29");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-26");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-25");
        
        // Verify all are Mondays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Monday);
        });
      }
    });
  });

  describe("Last Wednesday of month", () => {
    test("should return last Wednesdays of consecutive months", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Wednesday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Last Wednesdays: Jan 31, Feb 28, Mar 27
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-31");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-28");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-27");
        
        // Verify all are Wednesdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Wednesday);
        });
      }
    });
  });

  describe("Last Sunday of month", () => {
    test("should return last Sundays of consecutive months", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Sunday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Last Sundays: Jan 28, Feb 25, Mar 31
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-28");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-25");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-31");
        
        // Verify all are Sundays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Sunday);
        });
      }
    });
  });

  describe("Ensure dates don't exceed month boundary", () => {
    test("should confirm no later matching weekday exists in month", () => {
      // Confirm no later matching weekday exists in month
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Friday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // For each result, add 7 days
        result.forEach(date => {
          const nextWeek = date.add(7, TimeUnit.Days);
          
          // Assert resulting date is in a different month
          // Use .getMonth() comparison
          expect(nextWeek.getMonth()).not.toBe(date.getMonth());
        });
      }
    });

    test("should work with different weekdays", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const fridays = recurrence.onLastWeekdayOfMonth(WeekDay.Friday).times(2).get();
        const mondays = recurrence.onLastWeekdayOfMonth(WeekDay.Monday).times(2).get();
        
        // Test both Friday and Monday results
        [...fridays, ...mondays].forEach(date => {
          const nextWeek = date.add(7, TimeUnit.Days);
          expect(nextWeek.getMonth()).not.toBe(date.getMonth());
        });
      }
    });
  });

  describe("Monthly recurrence with last weekday", () => {
    test("should work with monthly recurrence unit", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Months });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Thursday).times(3).get();
        
        expect(result).toHaveLength(3);
        
        // Last Thursdays: Jan 25, Feb 29, Mar 28
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-01-25");
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-02-29");
        expect(result[2].format("YYYY-MM-DD")).toBe("2024-03-28");
        
        // Verify all are Thursdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Thursday);
        });
        
        // Verify they are the last Thursday of each month
        result.forEach(date => {
          const nextWeek = date.add(7, TimeUnit.Days);
          expect(nextWeek.getMonth()).not.toBe(date.getMonth());
        });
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
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Tuesday).times(2).get();
        
        expect(result).toHaveLength(2);
        
        // Should still get the last Tuesday of each month, regardless of start date
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-02-27"); // Last Tuesday of February
        expect(result[1].format("YYYY-MM-DD")).toBe("2024-03-26"); // Last Tuesday of March
        
        // Verify all are Tuesdays
        result.forEach(date => {
          expect(date.getDay()).toBe(WeekDay.Tuesday);
        });
        
        // Verify they are the last Tuesday of each month
        result.forEach(date => {
          const nextWeek = date.add(7, TimeUnit.Days);
          expect(nextWeek.getMonth()).not.toBe(date.getMonth());
        });
      }
    });
  });

  describe("Edge cases", () => {
    test("should handle months with different numbers of weeks", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        
        // Test all weekdays to ensure they work correctly
        const weekdays = [WeekDay.Sunday, WeekDay.Monday, WeekDay.Tuesday, WeekDay.Wednesday, WeekDay.Thursday, WeekDay.Friday, WeekDay.Saturday];
        
        weekdays.forEach(weekday => {
          const result = recurrence.onLastWeekdayOfMonth(weekday).times(1).get();
          
          expect(result).toHaveLength(1);
          expect(result[0].getDay()).toBe(weekday);
          
          // Verify it's the last occurrence in the month
          const nextWeek = result[0].add(7, TimeUnit.Days);
          expect(nextWeek.getMonth()).not.toBe(result[0].getMonth());
        });
      }
    });

    test("should handle leap year February", () => {
      const startDate = DateTime.from("2024-02-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurrence = new Recurrence(startDate, { unit: TimeUnit.Days });
        const result = recurrence.onLastWeekdayOfMonth(WeekDay.Thursday).times(1).get();
        
        expect(result).toHaveLength(1);
        expect(result[0].format("YYYY-MM-DD")).toBe("2024-02-29"); // Last Thursday of February 2024 (leap year)
        expect(result[0].getDay()).toBe(WeekDay.Thursday);
        
        // Verify it's the last Thursday of February
        const nextWeek = result[0].add(7, TimeUnit.Days);
        expect(nextWeek.getMonth()).toBe(2); // March
        expect(result[0].getMonth()).toBe(1); // February (0-indexed)
      }
    });
  });
});
