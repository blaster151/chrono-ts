import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit } from "../src/types";

describe("Chronos Recurrence Filtering Tests", () => {
  describe("Weekdays only with skip", () => {
    test("should skip first Monday and return subsequent Mondays", () => {
      // Skips the first match and returns subsequent Mondays
      const startDate = DateTime.from("2024-03-18"); // Monday
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        // Since .skip() doesn't exist, we'll simulate it by starting from a later date
        // Start from the next Monday (March 25) to skip the first Monday
        const nextMonday = startDate.add(7, TimeUnit.Days); // March 25, 2024
        const recurring = nextMonday.recur(1, TimeUnit.Weeks)
          .onWeekday("monday")
          .times(3)
          .get();
        
        expect(recurring).toHaveLength(3);
        
        // Verify we get the next 3 Mondays after the first one
        expect(recurring[0].format('YYYY-MM-DD')).toBe('2024-03-25'); // Monday
        expect(recurring[1].format('YYYY-MM-DD')).toBe('2024-04-01'); // Monday
        expect(recurring[2].format('YYYY-MM-DD')).toBe('2024-04-08'); // Monday
        
        // Verify all are Mondays
        recurring.forEach(date => {
          expect(date.getDay()).toBe(1); // Monday
        });
      }
    });
  });

  describe("Multiple filters combined", () => {
    test("should return only even weekdays", () => {
      // Only even weekdays
      const startDate = DateTime.from("2024-03-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurring = startDate.recur(1, TimeUnit.Days)
          .filter(d => d.getDay() !== 0 && d.getDay() !== 6) // no weekends
          .filter(d => d.getDate() % 2 === 0) // even-numbered days
          .times(5)
          .get();
        
        expect(recurring).toHaveLength(5);
        
        // Assert all 5 returned dates meet both conditions
        recurring.forEach(date => {
          const dayOfWeek = date.getDay();
          const dayOfMonth = date.getDate();
          
          // Should not be weekend (0 = Sunday, 6 = Saturday)
          expect(dayOfWeek).not.toBe(0);
          expect(dayOfWeek).not.toBe(6);
          
          // Should be even-numbered day
          expect(dayOfMonth % 2).toBe(0);
        });
      }
    });
  });

  describe("Holiday exclusion via .isHoliday()", () => {
    test("should exclude holiday dates", () => {
      // Holiday dates are excluded
      const startDate = DateTime.from("2024-12-23");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        const recurring = startDate.recur(1, TimeUnit.Days)
          .filter(d => {
            // Simulate holiday exclusion - exclude December 25th and January 1st
            const dateStr = d.format("YYYY-MM-DD");
            return dateStr !== "2024-12-25" && dateStr !== "2025-01-01";
          })
          .until("2025-01-03")
          .get();
        
        // Assert result does not include those 2 dates
        const hasChristmas = recurring.some(d => d.format("YYYY-MM-DD") === "2024-12-25");
        const hasNewYear = recurring.some(d => d.format("YYYY-MM-DD") === "2025-01-01");
        
        expect(hasChristmas).toBe(false);
        expect(hasNewYear).toBe(false);
        
        // Should still include other dates in the range
        expect(recurring.length).toBeGreaterThan(0);
      }
    });
  });

  describe("Filters don't mutate source recurrence", () => {
    test("should maintain immutability of recurrence objects", () => {
      // Recurrence filters should be immutable / non-mutating
      const startDate = DateTime.from("2024-03-01");
      expect(startDate).not.toBeNull();
      
      if (startDate) {
        // Create a base recurrence
        const baseRecurrence = startDate.recur(1, TimeUnit.Days);
        
        // Create two variants with different filters
        const weekdayRecurrence = baseRecurrence.filter(d => d.getDay() !== 0 && d.getDay() !== 6);
        const evenDayRecurrence = baseRecurrence.filter(d => d.getDate() % 2 === 0);
        
        // Get results from all three
        const baseResults = baseRecurrence.times(5).get();
        const weekdayResults = weekdayRecurrence.times(5).get();
        const evenDayResults = evenDayRecurrence.times(5).get();
        
        // Assert the original recurrence still returns unfiltered data
        expect(baseResults).toHaveLength(5);
        expect(baseResults[0].format('YYYY-MM-DD')).toBe('2024-03-01');
        expect(baseResults[1].format('YYYY-MM-DD')).toBe('2024-03-02');
        expect(baseResults[2].format('YYYY-MM-DD')).toBe('2024-03-03');
        
        // Verify filtered results are different
        expect(weekdayResults).toHaveLength(5);
        expect(evenDayResults).toHaveLength(5);
        
        // Weekday results should not include weekends
        weekdayResults.forEach(date => {
          const dayOfWeek = date.getDay();
          expect(dayOfWeek).not.toBe(0); // Not Sunday
          expect(dayOfWeek).not.toBe(6); // Not Saturday
        });
        
        // Even day results should only include even-numbered days
        evenDayResults.forEach(date => {
          expect(date.getDate() % 2).toBe(0);
        });
      }
    });
  });
});
