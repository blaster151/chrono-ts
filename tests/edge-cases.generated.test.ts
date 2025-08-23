import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit } from "../src/types";
import { Duration } from "../src/duration";

describe("Chronos Generated Edge Case Tests", () => {
  describe("Ambiguous date parsing", () => {
    test("should parse MM/DD/YYYY format correctly", () => {
      const parsed = DateTime.from("03/04/2024");
      expect(parsed).not.toBeNull();
      expect(parsed!.format("YYYY-MM-DD")).toBe("2024-03-04");
    });

    test("should reject DD/MM/YYYY format by default", () => {
      // Should match MM/DD/YYYY format only by default.
      const parsed = DateTime.from("19/03/2024");
      expect(parsed).toBeNull();
    });
  });

  describe("DST transition (spring forward)", () => {
    test("should handle spring forward DST transition", () => {
      const beforeDST = DateTime.from("2024-03-10T01:59:59", "America/New_York");
      expect(beforeDST).not.toBeNull();
      
      const afterDST = beforeDST!.add(1, TimeUnit.Minutes);
      const formatted = afterDST.format("YYYY-MM-DD HH:mm");
      
      // DST jump: 2 AM is skipped, so 1:59 + 1 minute = 3:00
      expect(formatted).toBe("2024-03-10 03:00");
    });
  });

  describe("Duration formatting", () => {
    test("should format 90 minutes correctly", () => {
      const duration = Duration.from(90, TimeUnit.Minutes);
      
      expect(duration.as(TimeUnit.Hours)).toBe(1.5);
      
      const formatted = duration.format();
      expect(formatted).toContain("1h");
      expect(formatted).toContain("30m");
    });
  });

  describe("Recurrence chain stack safety", () => {
    test("should handle chained filters without stack overflow", () => {
      const startDate = DateTime.from("2024-01-01");
      expect(startDate).not.toBeNull();
      
      const recurring = startDate!.recur(1, TimeUnit.Days)
        .filter(date => {
          // First filter: exclude weekends (0 = Sunday, 6 = Saturday)
          const dayOfWeek = date.getDay();
          return dayOfWeek !== 0 && dayOfWeek !== 6;
        })
        .filter(date => {
          // Second filter: only even-numbered days
          return date.getDate() % 2 === 0;
        })
        .get(5);
      
      expect(recurring).toHaveLength(5);
      
      // Verify all dates are weekdays and even-numbered
      recurring.forEach(date => {
        const dayOfWeek = date.getDay();
        const dayOfMonth = date.getDate();
        
        expect(dayOfWeek).not.toBe(0); // Not Sunday
        expect(dayOfWeek).not.toBe(6); // Not Saturday
        expect(dayOfMonth % 2).toBe(0); // Even day
      });
    });
  });
});
