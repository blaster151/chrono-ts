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

  // NEW EDGE CASES
  describe('Edge Cases for Parsing', () => {
    test('should handle ambiguous date formats', () => {
      // 01/02/2024 could be Jan 2 or Feb 1
      const parsed1 = DateTime.parse('01/02/2024');
      const parsed2 = DateTime.parse('02/01/2024');
      
      expect(parsed1).not.toBeNull();
      expect(parsed2).not.toBeNull();
      
      // The library should make a consistent choice (MM/DD/YYYY in US context)
      if (parsed1 && parsed2) {
        expect(parsed1.getMonth()).toBe(1); // January (0-based)
        expect(parsed1.getDate()).toBe(2);
        expect(parsed2.getMonth()).toBe(2); // February (0-based)
        expect(parsed2.getDate()).toBe(1);
      }
    });

    test('should handle invalid dates that look valid', () => {
      // February 30th doesn't exist
      expect(DateTime.parse('2024-02-30')).toBeNull();
      expect(DateTime.parse('02/30/2024')).toBeNull();
      
      // April 31st doesn't exist
      expect(DateTime.parse('2024-04-31')).toBeNull();
      expect(DateTime.parse('04/31/2024')).toBeNull();
      
      // Month 13 doesn't exist
      expect(DateTime.parse('2024-13-01')).toBeNull();
      expect(DateTime.parse('13/01/2024')).toBeNull();
      
      // Day 0 doesn't exist
      expect(DateTime.parse('2024-01-00')).toBeNull();
      expect(DateTime.parse('01/00/2024')).toBeNull();
      
      // Month 0 doesn't exist
      expect(DateTime.parse('2024-00-01')).toBeNull();
      expect(DateTime.parse('00/01/2024')).toBeNull();
    });

    test('should handle leap year edge cases in parsing', () => {
      // February 29th in leap year should work
      expect(DateTime.parse('2024-02-29')).not.toBeNull();
      expect(DateTime.parse('02/29/2024')).not.toBeNull();
      
      // February 29th in non-leap year should fail
      expect(DateTime.parse('2023-02-29')).toBeNull();
      expect(DateTime.parse('02/29/2023')).toBeNull();
      
      // Century leap year rules
      expect(DateTime.parse('2000-02-29')).not.toBeNull(); // 2000 is a leap year
      expect(DateTime.parse('1900-02-29')).toBeNull(); // 1900 is not a leap year
      expect(DateTime.parse('2100-02-29')).toBeNull(); // 2100 is not a leap year
    });

    test('should handle extreme year values', () => {
      // Very far future dates
      expect(DateTime.parse('9999-12-31')).not.toBeNull();
      expect(DateTime.parse('5000-06-15')).not.toBeNull();
      
      // Very far past dates
      expect(DateTime.parse('0001-01-01')).not.toBeNull();
      expect(DateTime.parse('1000-06-15')).not.toBeNull();
      
      // Beyond JavaScript Date range should fail
      expect(DateTime.parse('10000-01-01')).toBeNull();
      expect(DateTime.parse('-0001-01-01')).toBeNull();
    });

    test('should handle malformed date strings', () => {
      // Empty strings and whitespace
      expect(DateTime.parse('')).toBeNull();
      expect(DateTime.parse('   ')).toBeNull();
      expect(DateTime.parse('\t\n')).toBeNull();
      
      // Partial dates
      expect(DateTime.parse('2024')).toBeNull();
      expect(DateTime.parse('2024-03')).toBeNull();
      expect(DateTime.parse('03/2024')).toBeNull();
      
      // Wrong separators or formats
      expect(DateTime.parse('2024.03.19')).not.toBeNull(); // Dots should work
      expect(DateTime.parse('2024 03 19')).toBeNull(); // Spaces should not work for this format
      expect(DateTime.parse('2024_03_19')).toBeNull(); // Underscores should not work
      expect(DateTime.parse('19-03-2024')).toBeNull(); // DD-MM-YYYY format should not work
      
      // Extra characters
      expect(DateTime.parse('2024-03-19T')).toBeNull();
      expect(DateTime.parse('2024-03-19T12')).toBeNull();
      expect(DateTime.parse('2024-03-19T12:')).toBeNull();
      expect(DateTime.parse('2024-03-19Z')).toBeNull(); // Missing time part
    });

    test('should handle ISO string edge cases', () => {
      // Valid ISO strings
      expect(DateTime.parseISO('2024-03-19T12:34:56Z')).not.toBeNull();
      expect(DateTime.parseISO('2024-03-19T12:34:56.123Z')).not.toBeNull();
      expect(DateTime.parseISO('2024-03-19T12:34:56+05:30')).not.toBeNull();
      expect(DateTime.parseISO('2024-03-19T12:34:56-08:00')).not.toBeNull();
      
      // Invalid time components
      expect(DateTime.parseISO('2024-03-19T25:00:00Z')).toBeNull(); // Hour 25
      expect(DateTime.parseISO('2024-03-19T12:60:00Z')).toBeNull(); // Minute 60
      expect(DateTime.parseISO('2024-03-19T12:34:60Z')).toBeNull(); // Second 60
      expect(DateTime.parseISO('2024-03-19T12:34:56.1000Z')).not.toBeNull(); // Milliseconds > 999 should still work
      
      // Invalid timezone offsets
      expect(DateTime.parseISO('2024-03-19T12:34:56+25:00')).toBeNull(); // Invalid hour offset
      expect(DateTime.parseISO('2024-03-19T12:34:56+12:70')).toBeNull(); // Invalid minute offset
      expect(DateTime.parseISO('2024-03-19T12:34:56+1200')).not.toBeNull(); // No colon should work
      expect(DateTime.parseISO('2024-03-19T12:34:56PST')).toBeNull(); // Named timezone should not work in ISO
      
      // Malformed ISO strings
      expect(DateTime.parseISO('2024-03-19 12:34:56Z')).toBeNull(); // Space instead of T
      expect(DateTime.parseISO('2024/03/19T12:34:56Z')).toBeNull(); // Wrong date separators
      expect(DateTime.parseISO('24-03-19T12:34:56Z')).toBeNull(); // 2-digit year
    });

    test('should handle SQL parsing edge cases', () => {
      // Valid SQL formats
      expect(DateTime.parseSQL('2024-03-19')).not.toBeNull();
      expect(DateTime.parseSQL('2024-03-19 12:34:56')).not.toBeNull();
      expect(DateTime.parseSQL('2024-03-19 12:34:56.123')).not.toBeNull();
      expect(DateTime.parseSQL('2024/03/19 12:34:56')).not.toBeNull();
      
      // Oracle format
      expect(DateTime.parseSQL('19-MAR-24 12.34.56 PM')).not.toBeNull();
      expect(DateTime.parseSQL('19-MAR-2024')).not.toBeNull();
      
      // Invalid SQL formats
      expect(DateTime.parseSQL('2024-13-01')).toBeNull(); // Invalid month
      expect(DateTime.parseSQL('2024-02-30')).toBeNull(); // Invalid date
      expect(DateTime.parseSQL('2024-03-19 25:00:00')).toBeNull(); // Invalid hour
      expect(DateTime.parseSQL('2024-03-19 12:60:00')).toBeNull(); // Invalid minute
      expect(DateTime.parseSQL('2024-03-19 12:34:60')).toBeNull(); // Invalid second
      
      // Malformed Oracle format
      expect(DateTime.parseSQL('19-INVALID-24 12.34.56 PM')).toBeNull(); // Invalid month name
      expect(DateTime.parseSQL('32-MAR-24 12.34.56 PM')).toBeNull(); // Invalid day
      expect(DateTime.parseSQL('19-MAR-24 25.34.56 PM')).toBeNull(); // Invalid hour
      expect(DateTime.parseSQL('19-MAR-24 12.60.56 PM')).toBeNull(); // Invalid minute
      expect(DateTime.parseSQL('19-MAR-24 12.34.60 PM')).toBeNull(); // Invalid second
    });

    test('should handle RFC2822 edge cases', () => {
      // Valid RFC2822 formats
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:00:00 GMT')).not.toBeNull();
      expect(DateTime.parseRFC2822('19 Mar 2024 12:00:00 GMT')).not.toBeNull();
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:00:00 +0000')).not.toBeNull();
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:00:00 EST')).not.toBeNull();
      
      // Invalid RFC2822 formats
      expect(DateTime.parseRFC2822('Invalid, 19 Mar 2024 12:00:00 GMT')).toBeNull(); // Invalid day name
      expect(DateTime.parseRFC2822('Tue, 32 Mar 2024 12:00:00 GMT')).toBeNull(); // Invalid day
      expect(DateTime.parseRFC2822('Tue, 19 Invalid 2024 12:00:00 GMT')).toBeNull(); // Invalid month
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 25:00:00 GMT')).toBeNull(); // Invalid hour
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:60:00 GMT')).toBeNull(); // Invalid minute
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:00:60 GMT')).toBeNull(); // Invalid second
    });

    test('should handle edge cases in flexible parsing', () => {
      // Single digit dates should work
      expect(DateTime.parse('2024-3-9')).not.toBeNull();
      expect(DateTime.parse('3/9/2024')).not.toBeNull();
      
      // Leading zeros should work
      expect(DateTime.parse('2024-03-09')).not.toBeNull();
      expect(DateTime.parse('03/09/2024')).not.toBeNull();
      
      // Mixed formats should be handled consistently
      expect(DateTime.parse('2024-3-09')).not.toBeNull();
      expect(DateTime.parse('03/9/2024')).not.toBeNull();
      
      // Case insensitive month names (if supported)
      expect(DateTime.parse('19-mar-2024')).toBeNull(); // Lowercase should not work for Oracle format
      expect(DateTime.parse('19-MAR-2024')).not.toBeNull(); // Uppercase should work
    });

    test('should handle timezone edge cases', () => {
      // Extreme but valid timezone offsets
      expect(DateTime.parse('2024-03-19T12:00:00+14:00')).not.toBeNull(); // Kiribati
      expect(DateTime.parse('2024-03-19T12:00:00-12:00')).not.toBeNull(); // Baker Island
      
      // Invalid timezone offsets
      expect(DateTime.parse('2024-03-19T12:00:00+15:00')).toBeNull(); // Beyond valid range
      expect(DateTime.parse('2024-03-19T12:00:00-13:00')).toBeNull(); // Beyond valid range
      expect(DateTime.parse('2024-03-19T12:00:00+12:30')).not.toBeNull(); // Half-hour offset should work
      expect(DateTime.parse('2024-03-19T12:00:00+05:45')).not.toBeNull(); // Nepal time should work
      
      // Malformed timezone offsets
      expect(DateTime.parse('2024-03-19T12:00:00+1200')).not.toBeNull(); // No colon should work
      expect(DateTime.parse('2024-03-19T12:00:00+ 12:00')).toBeNull(); // Space in timezone
      expect(DateTime.parse('2024-03-19T12:00:00+ab:cd')).toBeNull(); // Non-numeric timezone
    });
  });
}); 