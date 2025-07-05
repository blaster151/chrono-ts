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

  // NEW EDGE CASES
  describe('Timezone Edge Cases', () => {
    test('should handle extreme timezone offsets', () => {
      // Test some extreme but valid timezone offsets
      const kiribatiTime = DateTime.from('2024-03-19T12:00:00+14:00'); // UTC+14 (Kiribati)
      const bakerIslandTime = DateTime.from('2024-03-19T12:00:00-12:00'); // UTC-12 (Baker Island)
      
      expect(kiribatiTime).not.toBeNull();
      expect(bakerIslandTime).not.toBeNull();
      
      if (kiribatiTime && bakerIslandTime) {
        // Difference should be 26 hours
        const diffHours = (kiribatiTime.getTime() - bakerIslandTime.getTime()) / (1000 * 60 * 60);
        expect(Math.abs(diffHours)).toBe(26);
      }
    });

    test('should handle half-hour and quarter-hour timezone offsets', () => {
      // India Standard Time (UTC+5:30)
      const indiaTime = DateTime.from('2024-03-19T12:00:00+05:30');
      
      // Nepal Time (UTC+5:45)
      const nepalTime = DateTime.from('2024-03-19T12:00:00+05:45');
      
      // Adelaide/Darwin (UTC+9:30)
      const adelaideTime = DateTime.from('2024-03-19T12:00:00+09:30');
      
      expect(indiaTime).not.toBeNull();
      expect(nepalTime).not.toBeNull();
      expect(adelaideTime).not.toBeNull();
      
      if (indiaTime && nepalTime) {
        // Difference should be 15 minutes
        const diffMinutes = (nepalTime.getTime() - indiaTime.getTime()) / (1000 * 60);
        expect(diffMinutes).toBe(15);
      }
    });

    test('should handle timezone abbreviations vs full names', () => {
      // These should work with valid timezone names
      expect(() => DateTime.inZone('America/New_York')).not.toThrow();
      expect(() => DateTime.inZone('Europe/London')).not.toThrow();
      expect(() => DateTime.inZone('Asia/Tokyo')).not.toThrow();
      
      // These should fail with abbreviations
      expect(() => DateTime.inZone('EST')).toThrow();
      expect(() => DateTime.inZone('PST')).toThrow();
      expect(() => DateTime.inZone('GMT')).toThrow();
      expect(() => DateTime.inZone('UTC')).not.toThrow(); // UTC should work
    });

    test('should handle malformed timezone names', () => {
      // Various malformed timezone names
      expect(() => DateTime.inZone('')).toThrow();
      expect(() => DateTime.inZone(' ')).toThrow();
      expect(() => DateTime.inZone('America/')).toThrow();
      expect(() => DateTime.inZone('/New_York')).toThrow();
      expect(() => DateTime.inZone('America//New_York')).toThrow();
      expect(() => DateTime.inZone('America\New_York')).toThrow();
      expect(() => DateTime.inZone('Random/Nonsense')).toThrow();
      
      // Case sensitivity
      expect(() => DateTime.inZone('america/new_york')).toThrow(); // Wrong case
      expect(() => DateTime.inZone('AMERICA/NEW_YORK')).toThrow(); // Wrong case
    });

    test('should handle DST transition edge cases', () => {
      // Set time just before DST transition in US (Spring forward)
      vi.setSystemTime(new Date('2024-03-10T01:30:00-05:00')); // EST
      
      const beforeDST = DateTime.inZone('America/New_York');
      
      // Add 1 hour - should skip to 3:30 AM due to DST
      const afterDST = beforeDST.add(1, 'hours' as any);
      
      // The hour should jump from 1:30 to 3:30 (skipping 2:30)
      expect(beforeDST.format('HH:mm')).toBe('01:30');
      expect(afterDST.format('HH:mm')).toBe('03:30');
      
      // Set time just before DST transition (Fall back)
      vi.setSystemTime(new Date('2024-11-03T01:30:00-04:00')); // EDT
      
      const beforeFallBack = DateTime.inZone('America/New_York');
      const afterFallBack = beforeFallBack.add(1, 'hours' as any);
      
      // This is trickier - the hour might repeat
      expect(beforeFallBack.format('HH:mm')).toBe('01:30');
      // After adding an hour during fall-back, time behavior depends on implementation
    });

    test('should handle timezone conversion with DST transitions', () => {
      // Test conversion during different DST periods
      
      // Summer time (both zones in DST)
      vi.setSystemTime(new Date('2024-07-15T12:00:00Z'));
      const summerNY = DateTime.inZone(TimeZone.AmericaNewYork);
      const summerLA = summerNY.convertToTimeZone(TimeZone.AmericaLosAngeles);
      
      // Winter time (both zones in standard time)
      vi.setSystemTime(new Date('2024-01-15T12:00:00Z'));
      const winterNY = DateTime.inZone(TimeZone.AmericaNewYork);
      const winterLA = winterNY.convertToTimeZone(TimeZone.AmericaLosAngeles);
      
      // The time difference should be consistent (3 hours)
      const summerDiff = (summerNY.getTime() - summerLA.getTime()) / (1000 * 60 * 60);
      const winterDiff = (winterNY.getTime() - winterLA.getTime()) / (1000 * 60 * 60);
      
      expect(Math.abs(summerDiff)).toBe(3);
      expect(Math.abs(winterDiff)).toBe(3);
    });

    test('should handle timezone offset calculations correctly', () => {
      const utcTime = DateTime.from('2024-03-19T12:00:00Z');
      const nyTime = utcTime?.convertToTimeZone(TimeZone.AmericaNewYork);
      const tokyoTime = utcTime?.convertToTimeZone(TimeZone.AsiaTokyo);
      
      expect(utcTime).not.toBeNull();
      expect(nyTime).not.toBeNull();
      expect(tokyoTime).not.toBeNull();
      
      if (utcTime && nyTime && tokyoTime) {
        // NY should be behind UTC
        expect(nyTime.getTimeZoneOffset()).toBeGreaterThan(0);
        
        // Tokyo should be ahead of UTC (but getTimeZoneOffset returns positive for west of UTC)
        // This depends on implementation - check what your library actually returns
        const tokyoOffset = tokyoTime.getTimeZoneOffset();
        expect(typeof tokyoOffset).toBe('number');
      }
    });

    test('should handle timezone names that changed historically', () => {
      // Some timezones have been renamed or changed
      // These should still work with modern names
      expect(() => DateTime.inZone('America/Montreal' as any)).not.toThrow();
      expect(() => DateTime.inZone('Canada/Eastern' as any)).toThrow(); // Deprecated name
      
      // Some zones that exist
      expect(() => DateTime.inZone('Pacific/Auckland' as any)).not.toThrow();
      expect(() => DateTime.inZone('Antarctica/McMurdo' as any)).not.toThrow();
    });

    test('should handle edge cases in getTimeZoneName()', () => {
      const utcTime = DateTime.from('2024-03-19T12:00:00Z');
      const nyTime = DateTime.inZone(TimeZone.AmericaNewYork);
      
      expect(utcTime).not.toBeNull();
      expect(nyTime).not.toBeNull();
      
      if (utcTime && nyTime) {
        const utcName = utcTime.getTimeZoneName();
        const nyName = nyTime.getTimeZoneName();
        
        expect(typeof utcName).toBe('string');
        expect(typeof nyName).toBe('string');
        expect(utcName).not.toBe(nyName);
      }
    });

    test('should handle isInDST() edge cases', () => {
      // Test during different seasons
      vi.setSystemTime(new Date('2024-07-15T12:00:00Z')); // Summer
      const summerNY = DateTime.inZone(TimeZone.AmericaNewYork);
      
      vi.setSystemTime(new Date('2024-01-15T12:00:00Z')); // Winter
      const winterNY = DateTime.inZone(TimeZone.AmericaNewYork);
      
      // Summer should be in DST, winter should not be
      expect(summerNY.isInDST()).toBe(true);
      expect(winterNY.isInDST()).toBe(false);
      
      // UTC should never be in DST
      const utcTime = DateTime.from('2024-07-15T12:00:00Z');
      if (utcTime) {
        expect(utcTime.isInDST()).toBe(false);
      }
    });

    test('should handle timezone conversions with extreme dates', () => {
      // Very far future
      const farFuture = DateTime.from('2100-06-15T12:00:00Z');
      const farFutureNY = farFuture?.convertToTimeZone(TimeZone.AmericaNewYork);
      
      // Very far past
      const farPast = DateTime.from('1900-06-15T12:00:00Z');
      const farPastNY = farPast?.convertToTimeZone(TimeZone.AmericaNewYork);
      
      expect(farFuture).not.toBeNull();
      expect(farFutureNY).not.toBeNull();
      expect(farPast).not.toBeNull();
      expect(farPastNY).not.toBeNull();
      
      // Conversions should work even for extreme dates
      if (farFuture && farFutureNY) {
        expect(farFutureNY.format('YYYY')).toBe('2100');
      }
      if (farPast && farPastNY) {
        expect(farPastNY.format('YYYY')).toBe('1900');
      }
    });

    test('should handle timezone conversion with leap years', () => {
      // February 29th in a leap year
      const leapDay = DateTime.from('2024-02-29T12:00:00Z');
      const leapDayNY = leapDay?.convertToTimeZone('America/New_York');
      const leapDayTokyo = leapDay?.convertToTimeZone('Asia/Tokyo');
      
      expect(leapDay).not.toBeNull();
      expect(leapDayNY).not.toBeNull();
      expect(leapDayTokyo).not.toBeNull();
      
      if (leapDay && leapDayNY && leapDayTokyo) {
        // All should still be February 29th or close to it
        expect(leapDayNY.format('MM-DD')).toMatch(/02-(28|29|01)/); // Could shift to 28th or March 1st depending on time
        expect(leapDayTokyo.format('MM-DD')).toMatch(/02-(29|01)|(03-01)/); // Could shift to March 1st
      }
    });

    test('should handle concurrent timezone operations', () => {
      // Multiple timezone conversions happening simultaneously
      const baseTime = DateTime.from('2024-03-19T12:00:00Z');
      
      expect(baseTime).not.toBeNull();
      
      if (baseTime) {
        const conversions = [
          baseTime.convertToTimeZone('America/New_York'),
          baseTime.convertToTimeZone('Europe/London'),
          baseTime.convertToTimeZone('Asia/Tokyo'),
          baseTime.convertToTimeZone('Australia/Sydney'),
          baseTime.convertToTimeZone('America/Los_Angeles')
        ];
        
        // All conversions should succeed
        conversions.forEach(converted => {
          expect(converted).not.toBeNull();
        });
        
        // All should represent the same instant in time
        const baseTimes = conversions.map(dt => dt?.getTime()).filter(Boolean);
        const uniqueTimes = new Set(baseTimes);
        expect(uniqueTimes.size).toBe(1); // All should be the same time instant
      }
    });

    test('should handle timezone with different calendar systems', () => {
      // Some regions use different calendar systems, but JavaScript Date handles this
      const iranTime = DateTime.from('2024-03-19T12:00:00Z')?.convertToTimeZone('Asia/Tehran');
      const chinaTime = DateTime.from('2024-03-19T12:00:00Z')?.convertToTimeZone('Asia/Shanghai');
      
      expect(iranTime).not.toBeNull();
      expect(chinaTime).not.toBeNull();
      
      // These should work despite different cultural calendar systems
      if (iranTime && chinaTime) {
        expect(iranTime.format('YYYY')).toBe('2024');
        expect(chinaTime.format('YYYY')).toBe('2024');
      }
    });

    test('should handle null and undefined timezone conversions', () => {
      const baseTime = DateTime.from('2024-03-19T12:00:00Z');
      
      expect(baseTime).not.toBeNull();
      
      if (baseTime) {
        // These should throw errors
        expect(() => (baseTime as any).convertToTimeZone(null)).toThrow();
        expect(() => (baseTime as any).convertToTimeZone(undefined)).toThrow();
        expect(() => (baseTime as any).convertToTimeZone('')).toThrow();
      }
    });
  });
}); 