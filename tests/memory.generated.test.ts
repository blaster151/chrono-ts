import { describe, test, expect, afterEach } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit } from "../src/types";

describe("Chronos Memory Stress Tests", () => {
  afterEach(() => {
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
  });

  test("Mass Recurrence Chain", () => {
    // Ensures chained filters are stack-safe and GC-friendly
    const startDate = DateTime.from("2020-01-01");
    expect(startDate).not.toBeNull();
    
    if (startDate) {
      // Create a recurrence chain with 1 day intervals
      let chain = startDate.recur(1, TimeUnit.Days);
      
      // Chain .filter(() => true) 100 times
      for (let i = 0; i < 100; i++) {
        chain = chain.filter(() => true);
      }
      
      // Call .get(5) - this should not crash or hang
      const result = chain.get(5);
      
      // Assert that the result is 5 items
      expect(result).toHaveLength(5);
      
      // Verify the first few dates are correct
      expect(result[0].format('YYYY-MM-DD')).toBe('2020-01-01');
      expect(result[1].format('YYYY-MM-DD')).toBe('2020-01-02');
      expect(result[2].format('YYYY-MM-DD')).toBe('2020-01-03');
      expect(result[3].format('YYYY-MM-DD')).toBe('2020-01-04');
      expect(result[4].format('YYYY-MM-DD')).toBe('2020-01-05');
      
      console.log("Memory chain test completed.");
    }
  });
});
