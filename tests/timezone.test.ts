import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { DateTime } from '../src/datetime';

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
    expect(nyTime.getTimeZoneOffset()).toBe(-240); // EDT is UTC-4
    expect(laTime.getTimeZoneOffset()).toBe(-420); // PDT is UTC-7
  });

  test('should handle invalid time zones', () => {
    expect(() => DateTime.inZone('Invalid/Zone')).toThrow('Invalid time zone');
  });

  test('should maintain time zone when converting', () => {
    const nyTime = DateTime.inZone('America/New_York');
    const tokyoTime = nyTime.convertToTimeZone('Asia/Tokyo');
    
    // Verify the conversion maintains the correct time difference
    const diffHours = (tokyoTime.getTime() - nyTime.getTime()) / (1000 * 60 * 60);
    expect(Math.abs(diffHours)).toBe(13); // NY to Tokyo is typically 13 hours ahead
  });
}); 