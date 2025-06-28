import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { DateTime, TimeUnit } from '../src/datetime';

describe('DateTime Relative Time Formatting', () => {
  beforeEach(() => {
    // Set a fixed system time for all tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-19T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('should format relative time from now', () => {
    const now = DateTime.now();
    const future = now.add(2, TimeUnit.Hours);
    const past = now.subtract(3, TimeUnit.Days);

    expect(future.fromNow()).toBe('in 2 hours');
    expect(past.fromNow()).toBe('3 days ago');
  });

  test('should handle singular vs plural units', () => {
    const now = DateTime.now();
    
    // Test singular units
    expect(now.add(1, TimeUnit.Minutes).fromNow()).toBe('in a minute');
    expect(now.add(1, TimeUnit.Hours).fromNow()).toBe('in an hour');
    expect(now.add(1, TimeUnit.Days).fromNow()).toMatch(/^(in a day|tomorrow)$/);
    expect(now.add(1, TimeUnit.Months).fromNow()).toBe('in a month');
    expect(now.add(1, TimeUnit.Years).fromNow()).toBe('in a year');

    // Test plural units
    expect(now.add(2, TimeUnit.Minutes).fromNow()).toBe('in 2 minutes');
    expect(now.add(2, TimeUnit.Hours).fromNow()).toBe('in 2 hours');
    expect(now.add(2, TimeUnit.Days).fromNow()).toBe('in 2 days');
    expect(now.add(2, TimeUnit.Months).fromNow()).toBe('in 2 months');
    expect(now.add(2, TimeUnit.Years).fromNow()).toBe('in 2 years');
  });

  test('should format relative time between two dates', () => {
    const dt1 = DateTime.from('2025-03-19T10:00:00Z');
    const dt2 = DateTime.from('2025-03-19T12:00:00Z');
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt1!.from(dt2!)).toBe('in 2 hours');
    expect(dt2!.from(dt1!)).toBe('2 hours ago');
  });

  test('should support different styles', () => {
    const now = DateTime.now();
    const future = now.add(1, TimeUnit.Hours);

    expect(future.fromNow({ style: 'long' })).toBe('in an hour');
    expect(future.fromNow({ style: 'short' })).toBe('in 1 hr');
    expect(future.fromNow({ style: 'narrow' })).toBe('1h');
  });

  test('should format calendar time', () => {
    const now = DateTime.now();
    const tomorrow = now.add(1, TimeUnit.Days);
    const yesterday = now.subtract(1, TimeUnit.Days);
    const nextWeek = now.add(7, TimeUnit.Days);

    expect(now.calendar()).toBe('today at 12:00');
    expect(tomorrow.calendar()).toBe('tomorrow at 12:00');
    expect(yesterday.calendar()).toBe('yesterday at 12:00');
    expect(nextWeek.calendar()).toMatch(/^next \w+ at 12:00$/); // Should include "next" prefix
  });

  test('should handle special calendar times', () => {
    const now = DateTime.now();
    const midnight = DateTime.from('2024-03-20T00:00:00Z');
    const noon = DateTime.from('2024-03-20T12:00:00Z');
    expect(midnight).not.toBeNull();
    expect(noon).not.toBeNull();

    expect(midnight!.calendar()).toBe('tomorrow at 00:00');
    expect(noon!.calendar()).toBe('tomorrow at 12:00');
  });

  test('should support different locales', () => {
    const now = DateTime.now();
    const future = now.add(1, TimeUnit.Days);

    // Spanish
    expect(future.fromNow({ locale: 'es' })).toBe('en 1 día');
    expect(future.calendar({ locale: 'es' })).toBe('mañana a las 12:00');

    // French
    expect(future.fromNow({ locale: 'fr' })).toBe('dans 1 jour');
    expect(future.calendar({ locale: 'fr' })).toMatch(/demain/);
  });

  test('should handle leap year transitions', () => {
    // Set system time to February 28th of a leap year
    vi.setSystemTime(new Date('2024-02-28T12:00:00Z'));
    const leapYearDate = DateTime.now();

    // Adding one month should go to March 28th
    expect(leapYearDate.add(1, TimeUnit.Months).format('YYYY-MM-DD')).toBe('2024-03-28');

    // Set system time to February 28th of a non-leap year
    vi.setSystemTime(new Date('2023-02-28T12:00:00Z'));
    const nonLeapYearDate = DateTime.now();

    // Adding one month should still go to March 28th
    expect(nonLeapYearDate.add(1, TimeUnit.Months).format('YYYY-MM-DD')).toBe('2023-03-28');
  });

  test('should handle DST transitions', () => {
    // Test during DST transition (e.g., Spring forward)
    vi.setSystemTime(new Date('2024-03-10T06:00:00Z')); // UTC time during US DST transition
    const dstTransition = DateTime.now();

    // Adding one hour during DST transition
    const afterDST = dstTransition.add(1, TimeUnit.Hours);
    expect(afterDST.fromNow()).toBe('in an hour');
  });

  test('should handle error cases', () => {
    expect(DateTime.from('invalid-date')?.fromNow()).toBeUndefined();
    expect(() => DateTime.from('2024-03-19T12:00:00Z')?.from(null as any)).toThrow();
  });

  test('should handle to/toNow methods', () => {
    const dt1 = DateTime.from('2025-03-19T10:00:00Z');
    const dt2 = DateTime.from('2025-03-19T12:00:00Z');
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt2!.toNow()).toMatch(/^(in|ago)/);
    expect(dt2!.to(dt1!)).toBe('2 hours ago');
  });
}); 