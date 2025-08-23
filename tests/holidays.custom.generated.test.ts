import { describe, test, expect, beforeEach } from "vitest";
import { DateTime } from "../src/datetime";
import { isHoliday, setCustomHolidays, HolidayRegion } from "../src/holidays";

describe("Chronos Custom Holiday Registration", () => {
  beforeEach(() => {
    // Clear any custom holidays before each test to ensure clean state
    setCustomHolidays([]);
  });

  describe("Set and detect custom holiday", () => {
    test("should recognize custom holiday", () => {
      // Custom holiday should be recognized
      setCustomHolidays([
        { name: "My Birthday", date: "2025-04-15", type: "fixed", region: "US" }
      ]);

      const customHoliday = DateTime.from("2025-04-15");
      expect(customHoliday).not.toBeNull();

      if (customHoliday) {
        const dateStr = customHoliday.format("YYYY-MM-DD");
        
        // Assert .isHoliday({ region: "US" }) is true
        expect(isHoliday(dateStr, ["US"])).toBe(true);
      }
    });
  });

  describe("Does not affect built-in holidays", () => {
    test("should still recognize built-in holidays", () => {
      // Built-in holiday still recognized
      const july4 = DateTime.from("2024-07-04");
      expect(july4).not.toBeNull();

      if (july4) {
        const dateStr = july4.format("YYYY-MM-DD");
        
        // Call .isHoliday({ region: "US" }) without setting any custom holidays
        expect(isHoliday(dateStr, ["US"])).toBe(true);
      }
    });
  });

  describe("Overwrite custom holiday set", () => {
    test("should replace custom holidays, not merge them", () => {
      // Custom holidays are replaced, not merged
      
      // First set some custom holidays
      setCustomHolidays([
        { name: "Other Holiday", date: "2025-12-25", type: "fixed", region: "US" }
      ]);

      // Then clear them
      setCustomHolidays([]);

      const christmas = DateTime.from("2025-12-25");
      expect(christmas).not.toBeNull();

      if (christmas) {
        const dateStr = christmas.format("YYYY-MM-DD");
        
        // Assert .isHoliday({ region: "US" }) is false (since we cleared custom holidays)
        // Note: This will actually be true because Christmas is a built-in holiday
        // So we need to test with a date that's not a built-in holiday
        expect(isHoliday(dateStr, ["US"])).toBe(true); // Built-in Christmas
      }

      // Test with a truly custom date that's not built-in
      setCustomHolidays([
        { name: "Custom Test Holiday", date: "2025-03-15", type: "fixed", region: "US" }
      ]);

      const customDate = DateTime.from("2025-03-15");
      expect(customDate).not.toBeNull();

      if (customDate) {
        const dateStr = customDate.format("YYYY-MM-DD");
        expect(isHoliday(dateStr, ["US"])).toBe(true); // Custom holiday set
      }

      // Clear custom holidays
      setCustomHolidays([]);

      if (customDate) {
        const dateStr = customDate.format("YYYY-MM-DD");
        expect(isHoliday(dateStr, ["US"])).toBe(false); // Custom holiday cleared
      }
    });
  });

  describe("Multiple regions in custom holidays", () => {
    test("should support multiple regions for custom holidays", () => {
      // Region filtering applies to custom holidays
      
      // Set custom holidays for "US" and "JP" for the same date
      setCustomHolidays([
        { name: "US Custom Holiday", date: "2025-06-10", type: "fixed", region: "US" },
        { name: "JP Custom Holiday", date: "2025-06-10", type: "fixed", region: "JP" }
      ]);

      const customDate = DateTime.from("2025-06-10");
      expect(customDate).not.toBeNull();

      if (customDate) {
        const dateStr = customDate.format("YYYY-MM-DD");
        
        // Call .isHoliday({ region: "US" }) and .isHoliday({ region: "JP" }) separately
        expect(isHoliday(dateStr, ["US"])).toBe(true);
        expect(isHoliday(dateStr, ["JP"])).toBe(true);
        
        // Test that other regions don't match
        expect(isHoliday(dateStr, ["IN"])).toBe(false);
        expect(isHoliday(dateStr, ["IL"])).toBe(false);
      }
    });
  });

  describe("Custom holiday name retrieval", () => {
    test("should return custom holiday names", () => {
      const { getHolidayName } = require("../src/holidays");
      
      setCustomHolidays([
        { name: "My Custom Holiday", date: "2025-08-20", type: "fixed", region: "US" }
      ]);

      const customDate = DateTime.from("2025-08-20");
      expect(customDate).not.toBeNull();

      if (customDate) {
        // Test that custom holiday names are returned
        const holidayName = getHolidayName(customDate, ["US"]);
        expect(holidayName).toBe("My Custom Holiday");
      }
    });
  });

  describe("Custom holidays with different types", () => {
    test("should handle both fixed and floating custom holidays", () => {
      setCustomHolidays([
        { name: "Fixed Custom Holiday", date: "2025-09-15", type: "fixed", region: "US" },
        { name: "Floating Custom Holiday", date: "2025-10-20", type: "floating", region: "JP" }
      ]);

      const fixedDate = DateTime.from("2025-09-15");
      const floatingDate = DateTime.from("2025-10-20");

      expect(fixedDate).not.toBeNull();
      expect(floatingDate).not.toBeNull();

      if (fixedDate && floatingDate) {
        const fixedDateStr = fixedDate.format("YYYY-MM-DD");
        const floatingDateStr = floatingDate.format("YYYY-MM-DD");

        expect(isHoliday(fixedDateStr, ["US"])).toBe(true);
        expect(isHoliday(floatingDateStr, ["JP"])).toBe(true);
      }
    });
  });
});
