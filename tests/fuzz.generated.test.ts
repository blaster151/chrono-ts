import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";

describe("Chronos Fuzz Tests", () => {
  describe("Leap Year Validation", () => {
    test("should correctly validate leap years from 1996 to 2104", () => {
      // Ensures leap year recognition across multiple centuries
      for (let year = 1996; year <= 2104; year++) {
        const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        const dateString = `${year}-02-29`;
        const parsed = DateTime.from(dateString);
        
        if (isLeapYear) {
          // If it's a leap year, should return a valid object
          expect(parsed).not.toBeNull();
          if (parsed) {
            expect(parsed.getYear()).toBe(year);
            expect(parsed.getMonth()).toBe(2); // February (0-based)
            expect(parsed.getDate()).toBe(29);
          }
        } else {
          // If it's not a leap year, should return null for invalid date
          expect(parsed).toBeNull();
        }
      }
    });
  });

  describe("Round-Trip Date Integrity", () => {
    test("should maintain integrity through parse -> format -> parse cycle", () => {
      // Ensures that parse -> format -> parse is lossless
      for (let i = 0; i < 1000; i++) {
        // Generate random year between 2000-2100
        const year = 2000 + Math.floor(Math.random() * 101);
        const month = 1 + Math.floor(Math.random() * 12);
        const day = 1 + Math.floor(Math.random() * 28); // Use 28 to avoid month length issues
        const hour = Math.floor(Math.random() * 24);
        const minute = Math.floor(Math.random() * 60);
        const second = Math.floor(Math.random() * 60);
        
        // Create ISO timestamp
        const originalTimestamp = `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}T${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:${second.toString().padStart(2, '0')}Z`;
        
        // Parse the timestamp
        const parsed = DateTime.from(originalTimestamp);
        expect(parsed).not.toBeNull();
        
        if (parsed) {
          // Serialize back to ISO string
          const serialized = parsed.toISOString();
          
          // Parse again
          const reparsed = DateTime.from(serialized);
          expect(reparsed).not.toBeNull();
          
          // Assert the original input and output are equivalent to the second
          if (reparsed) {
            // Clamp precision to seconds for comparison
            const originalClamped = originalTimestamp.substring(0, 19) + 'Z';
            const serializedClamped = serialized.substring(0, 19) + 'Z';
            expect(serializedClamped).toBe(originalClamped);
          }
        }
      }
    });
  });

  describe("Fuzzed Arithmetic Consistency", () => {
    test("should maintain consistency under random add/subtract operations", () => {
      // Tests symmetry of add/subtract operations under random conditions
      for (let i = 0; i < 100; i++) {
        const original = DateTime.from("2024-01-01");
        expect(original).not.toBeNull();
        
        if (original) {
          // Add a random number of days (0-365)
          const randomDays = Math.floor(Math.random() * 366);
          const afterAdd = original.add(randomDays, 'days');
          
          // Subtract the same amount
          const afterSubtract = afterAdd.subtract(randomDays, 'days');
          
          // Assert the result equals the original
          expect(afterSubtract.getTime()).toBe(original.getTime());
          expect(afterSubtract.format('YYYY-MM-DD')).toBe(original.format('YYYY-MM-DD'));
        }
      }
    });
  });
});
