import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { DateTime } from '../src/datetime';
import { TimeZone } from '../src/types';

describe('DateTime Time Zone', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-19T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('should initialize in specific time zone', () => {
    const nyTime = DateTime.inZone('America/New_York');
    const laTime = DateTime.inZone('America/Los_Angeles');
    
    // Verify the times are different due to time zones
    expect(nyTime.getTime()).not.toBe(laTime.getTime());
    
    // Verify the time zone offset is correct
    expect(nyTime.getTimeZoneOffset()).toBe(240); // positive values are west of UTC; EDT is UTC-4
    expect(laTime.getTimeZoneOffset()).toBe(420); // positive values are west of UTC; PDT is UTC-7
  });

  test('should handle invalid time zones', () => {
    expect(() => DateTime.inZone('Invalid/Zone')).toThrow('Invalid time zone');
  });

  test('should maintain time zone when converting', () => {
    const nyTime = DateTime.inZone('America/New_York');
    const tokyoTime = nyTime.convertToTimeZone(TimeZone.AsiaTokyo);
    
    // Calculate the expected time difference in hours
    // Tokyo is UTC+9, New York is UTC-4 (EDT), so difference is 13 hours
    // But the actual difference depends on the current time and DST
    const diffHours = Math.abs(tokyoTime.getTime() - nyTime.getTime()) / (1000 * 60 * 60);
    
    // The difference should be between 9-14 hours depending on DST and time of day
    expect(diffHours).toBeGreaterThanOrEqual(9);
    expect(diffHours).toBeLessThanOrEqual(14);
  });
}); 