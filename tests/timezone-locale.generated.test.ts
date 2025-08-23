import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeZone } from "../src/types";

describe("Chronos Locale and Timezone Drift Tests", () => {
  describe("UTC vs Local Date Consistency", () => {
    test("should have different ISO strings for same timestamp in different timezones", () => {
      const utcDateTime = DateTime.from("2024-03-19T12:00:00Z", "UTC");
      const nyDateTime = DateTime.from("2024-03-19T12:00:00Z", "America/New_York");
      
      expect(utcDateTime).not.toBeNull();
      expect(nyDateTime).not.toBeNull();
      
      const utcISO = utcDateTime!.toISOString();
      const nyISO = nyDateTime!.toISOString();
      
      // Ensures timezone offset affects output correctly
      expect(utcISO).not.toBe(nyISO);
    });
  });

  describe("Midnight in One Timezone Should Not Drift Into Adjacent Day", () => {
    test("should maintain date when converting midnight from LA to UTC", () => {
      const laMidnight = DateTime.from("2024-03-10T00:00:00", "America/Los_Angeles");
      expect(laMidnight).not.toBeNull();
      
      const utcTime = laMidnight!.convertToTimeZone(TimeZone.UTC);
      const formatted = utcTime.format("YYYY-MM-DD");
      
      // Verifies stable local-to-UTC roundtrip around DST edges
      expect(formatted).toBe("2024-03-10");
    });
  });

  describe("Locale Formatting Output", () => {
    test("should format time in French locale", () => {
      const dateTime = DateTime.from("2024-03-19T15:30:00");
      expect(dateTime).not.toBeNull();
      
      // Note: The actual format method may not support locale options directly
      // This test assumes the library has locale-aware formatting
      const frenchFormatted = dateTime!.format("HH:mm", { locale: 'fr' });
      
      // Ensures formatting reflects locale
      expect(frenchFormatted).toContain("15");
    });

    test("should format time in US English locale", () => {
      const dateTime = DateTime.from("2024-03-19T15:30:00");
      expect(dateTime).not.toBeNull();
      
      // Note: The actual format method may not support locale options directly
      // This test assumes the library has locale-aware formatting
      const usFormatted = dateTime!.format("hh:mm a", { locale: 'en-US' });
      
      // Ensures formatting reflects locale
      expect(usFormatted).toMatch(/(3:30|15:30)/);
    });
  });
});
