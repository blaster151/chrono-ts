import { describe, test, expect, afterEach } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit, TimeZone } from "../src/types";
import { Duration } from "../src/duration";

// Memory monitoring helper
function getMemoryUsage() {
  return process.memoryUsage().heapUsed;
}

describe('Memory Usage Tests', () => {
  afterEach(() => {
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
  });

  test('should not leak memory with basic DateTime operations', () => {
    const startMemory = getMemoryUsage();
    
    for (let i = 0; i < 1000; i++) {
      const dt = DateTime.from("2024-02-29")!;
      const result = dt.add(1, TimeUnit.Years);
      expect(result.format('YYYY-MM-DD')).toBe('2025-02-28');
    }
    
    const endMemory = getMemoryUsage();
    const memoryUsed = endMemory - startMemory;
    
    // Should use less than 10MB
    expect(memoryUsed).toBeLessThan(10 * 1024 * 1024);
  });

  test('should not leak memory with Duration operations', () => {
    const startMemory = getMemoryUsage();
    
    for (let i = 0; i < 1000; i++) {
      const dur = Duration.from(1000, TimeUnit.Days);
      const result = dur.as(TimeUnit.Years);
      expect(result).toBeGreaterThan(2);
    }
    
    const endMemory = getMemoryUsage();
    const memoryUsed = endMemory - startMemory;
    
    // Should use less than 10MB
    expect(memoryUsed).toBeLessThan(10 * 1024 * 1024);
  });

  test('should not leak memory with timezone conversions', () => {
    const startMemory = getMemoryUsage();
    
    for (let i = 0; i < 100; i++) {
      const utcDate = DateTime.from("2024-02-29T12:00:00Z")!;
      const nyTime = utcDate.convertToTimeZone(TimeZone.AmericaNewYork);
      const londonTime = utcDate.convertToTimeZone(TimeZone.EuropeLondon);
      const tokyoTime = utcDate.convertToTimeZone(TimeZone.AsiaTokyo);
      
      expect(nyTime.format('YYYY-MM-DD')).toBe('2024-02-29');
      expect(londonTime.format('YYYY-MM-DD')).toBe('2024-02-29');
      expect(tokyoTime.format('YYYY-MM-DD')).toBe('2024-02-29');
    }
    
    const endMemory = getMemoryUsage();
    const memoryUsed = endMemory - startMemory;
    
    // Should use less than 10MB
    expect(memoryUsed).toBeLessThan(10 * 1024 * 1024);
  });

  test('should not leak memory with small recurrence operations', () => {
    const startMemory = getMemoryUsage();
    
    for (let i = 0; i < 10; i++) {
      const start = DateTime.from("2024-01-01")!;
      const recur = start.recur(1, TimeUnit.Days);
      const result = recur.times(5).get();
      
      expect(result).toHaveLength(5);
      expect(result[0].format('YYYY-MM-DD')).toBe('2024-01-01');
    }
    
    const endMemory = getMemoryUsage();
    const memoryUsed = endMemory - startMemory;
    
    // Should use less than 10MB
    expect(memoryUsed).toBeLessThan(10 * 1024 * 1024);
  });
}); 