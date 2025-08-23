import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit } from "../src/types";

describe("Chronos Performance Tests", () => {
  test("parse() throughput test", () => {
    const startTime = performance.now();
    
    // Call DateTime.parse("2024-03-19") 10,000 times
    for (let i = 0; i < 10000; i++) {
      DateTime.parse("2024-03-19");
    }
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    console.log("Parse x10k took", duration, "ms");
    
    // Assert the duration is less than 1000ms
    expect(duration).toBeLessThan(1000);
  });

  test("recurrence.get() scalability", () => {
    const startTime = performance.now();
    
    // Use DateTime.now().recur(1, TimeUnit.Days) with business days filter
    const recurring = DateTime.now().recur(1, TimeUnit.Days)
      .filter(date => {
        // Filter to business days only (Monday = 1, Friday = 5)
        const dayOfWeek = date.getDay();
        return dayOfWeek >= 1 && dayOfWeek <= 5;
      });
    
    const result = recurring.get(1000);
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    console.log("Recurrence x1000 took", duration, "ms");
    
    // Assert the result length is 1000
    expect(result).toHaveLength(1000);
    
    // Assert the duration is less than 2000ms
    expect(duration).toBeLessThan(2000);
  });
});
