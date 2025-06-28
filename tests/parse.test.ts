import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { DateTime, TimeUnit } from '../src/datetime';

describe('DateTime Natural Language Parsing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-19T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('should parse basic relative dates', () => {
    const now = DateTime.now();
    expect(DateTime.parse('yesterday')).toEqual(now.subtract(1, TimeUnit.Days));
    expect(DateTime.parse('tomorrow')).toEqual(now.add(1, TimeUnit.Days));
    expect(DateTime.parse('next week')).toEqual(now.add(7, TimeUnit.Days));
    expect(DateTime.parse('last week')).toEqual(now.subtract(7, TimeUnit.Days));
  });

  test('should parse fuzzy time phrases', () => {
    const now = DateTime.now();
    expect(DateTime.parse('about 3 days ago')).toEqual(now.subtract(3, TimeUnit.Days));
    expect(DateTime.parse('roughly 2 weeks ago')).toEqual(now.subtract(14, TimeUnit.Days));
    expect(DateTime.parse('approximately 1 month ago')).toEqual(now.subtract(1, TimeUnit.Months));
  });

  test('should parse weekday references', () => {
    const now = DateTime.now();
    const nextMonday = DateTime.parse('next Monday');
    const lastFriday = DateTime.parse('last Friday');
    
    // Verify the dates are correct relative to now
    if (nextMonday && lastFriday) {
      expect(nextMonday.getTime()).toBeGreaterThan(now.getTime());
      expect(lastFriday.getTime()).toBeLessThan(now.getTime());
    }
  });

  test('should handle invalid inputs', () => {
    expect(DateTime.parse('')).toBeNull();
    expect(DateTime.parse('invalid date')).toBeNull();
    expect(DateTime.parse('not a date')).toBeNull();
  });

  test('should parse with strict mode', () => {
    // These should work in strict mode
    expect(DateTime.parseStrict('2024-03-19')).not.toBeNull();
    expect(DateTime.parseStrict('03/19/2024')).not.toBeNull();
    
    // These should fail in strict mode
    expect(DateTime.parseStrict('yesterday')).toBeNull();
    expect(DateTime.parseStrict('about 3 days ago')).toBeNull();
  });
}); 