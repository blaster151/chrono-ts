import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { DateTime, TimeUnit } from "../src/datetime";

// These are heuristic-based: output may depend on current day and internal rules. Fix the reference date using mocking if necessary.

describe("Chronos Natural Language Parsing Tests", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Mock DateTime.now() as Monday, March 18, 2024
    vi.setSystemTime(new Date('2024-03-18T12:00:00Z')); // Monday
    DateTime.setNow(() => new Date('2024-03-18T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    DateTime.resetNow();
  });

  describe("Named Relative Days", () => {
    test("should parse yesterday, today, and tomorrow correctly", () => {
      const yesterday = DateTime.parse("yesterday");
      const today = DateTime.parse("today");
      const tomorrow = DateTime.parse("tomorrow");

      expect(yesterday).not.toBeNull();
      expect(today).not.toBeNull();
      expect(tomorrow).not.toBeNull();

      // Assert they are 1 day apart as expected
      expect(today!.diff(yesterday!, TimeUnit.Days)).toBe(1);
      expect(tomorrow!.diff(today!, TimeUnit.Days)).toBe(1);
      expect(tomorrow!.diff(yesterday!, TimeUnit.Days)).toBe(2);
    });
  });

  describe("Week-Based Keywords", () => {
    test("should parse next week and last week correctly", () => {
      const now = DateTime.now();
      const nextWeek = DateTime.parse("next week");
      const lastWeek = DateTime.parse("last week");

      expect(nextWeek).not.toBeNull();
      expect(lastWeek).not.toBeNull();

      // Assert "next week" is 7 days ahead of today
      expect(nextWeek!.diff(now, TimeUnit.Days)).toBe(7);

      // Assert "last week" is 7 days behind
      expect(now.diff(lastWeek!, TimeUnit.Days)).toBe(7);
    });
  });

  describe("Named Weekdays", () => {
    test("should parse next Friday and last Friday from Monday", () => {
      const now = DateTime.now(); // Monday, March 18, 2024
      const nextFriday = DateTime.parse("next Friday");
      const lastFriday = DateTime.parse("last Friday");

      expect(nextFriday).not.toBeNull();
      expect(lastFriday).not.toBeNull();

      // From Monday, next Friday should be 4 days ahead (Friday, March 22)
      expect(nextFriday!.diff(now, TimeUnit.Days)).toBe(4);
      expect(nextFriday!.format("YYYY-MM-DD ddd")).toBe("2024-03-22 Fri");

      // From Monday, last Friday should be 3 days behind (Friday, March 15)
      expect(now.diff(lastFriday!, TimeUnit.Days)).toBe(3);
      expect(lastFriday!.format("YYYY-MM-DD ddd")).toBe("2024-03-15 Fri");
    });
  });
});
