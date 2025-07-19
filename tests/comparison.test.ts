import { describe, test, expect } from 'vitest';
import { Duration, DateTime, TimeUnits, MixedUnitComparisonError } from '../src/index';

describe('Duration Comparison Methods', () => {
  describe('approximatelyEquals', () => {
    test('should return true for equal durations within tolerance', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const d2 = Duration.from(59, TimeUnits.Minutes);
      const tolerance = Duration.from(5, TimeUnits.Minutes);
      
      expect(d1.approximatelyEquals(d2, tolerance)).toBe(true);
    });

    test('should return false for durations outside tolerance', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const d2 = Duration.from(50, TimeUnits.Minutes);
      const tolerance = Duration.from(5, TimeUnits.Minutes);
      
      expect(d1.approximatelyEquals(d2, tolerance)).toBe(false);
    });

    test('should handle same unit types directly', () => {
      const d1 = Duration.from(2, TimeUnits.Hours);
      const d2 = Duration.from(3, TimeUnits.Hours);
      const tolerance = Duration.from(30, TimeUnits.Minutes);
      
      expect(d1.approximatelyEquals(d2, tolerance)).toBe(false);
      
      const d3 = Duration.from(2.5, TimeUnits.Hours);
      expect(d1.approximatelyEquals(d3, tolerance)).toBe(true);
    });

    test('should throw error for calendar unit tolerance', () => {
      const d1 = Duration.from(1, TimeUnits.Days);
      const d2 = Duration.from(2, TimeUnits.Days);
      const calendarTolerance = Duration.from(1, TimeUnits.Months);
      
      expect(() => {
        d1.approximatelyEquals(d2, calendarTolerance);
      }).toThrow(MixedUnitComparisonError);
    });

    test('should throw error for mixed calendar/fixed unit comparison', () => {
      const calendarDuration = Duration.from(1, TimeUnits.Years);
      const fixedDuration = Duration.from(365, TimeUnits.Days);
      const tolerance = Duration.from(1, TimeUnits.Days);
      
      expect(() => {
        calendarDuration.approximatelyEquals(fixedDuration, tolerance);
      }).toThrow(MixedUnitComparisonError);
    });

    test('should handle null/undefined inputs gracefully', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const tolerance = Duration.from(5, TimeUnits.Minutes);
      
      expect(d1.approximatelyEquals(null as any, tolerance)).toBe(false);
      expect(d1.approximatelyEquals(undefined as any, tolerance)).toBe(false);
      expect(d1.approximatelyEquals(d1, null as any)).toBe(false);
      expect(d1.approximatelyEquals(d1, undefined as any)).toBe(false);
    });

    test('should compare fixed units correctly', () => {
      const d1 = Duration.from(1, TimeUnits.Days);
      const d2 = Duration.from(23, TimeUnits.Hours);
      const tolerance = Duration.from(2, TimeUnits.Hours);
      
      expect(d1.approximatelyEquals(d2, tolerance)).toBe(true); // 24h ≈ 23h ± 2h
    });
  });

  describe('exactlyEquals', () => {
    test('should return true for identical durations', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const d2 = Duration.from(1, TimeUnits.Hours);
      
      expect(d1.exactlyEquals(d2)).toBe(true);
    });

    test('should return false for different units even if same duration', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const d2 = Duration.from(60, TimeUnits.Minutes);
      
      expect(d1.exactlyEquals(d2)).toBe(false);
    });

    test('should return false for different values', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const d2 = Duration.from(2, TimeUnits.Hours);
      
      expect(d1.exactlyEquals(d2)).toBe(false);
    });

    test('should handle calendar units', () => {
      const d1 = Duration.from(1, TimeUnits.Years);
      const d2 = Duration.from(1, TimeUnits.Years);
      const d3 = Duration.from(12, TimeUnits.Months);
      
      expect(d1.exactlyEquals(d2)).toBe(true);
      expect(d1.exactlyEquals(d3)).toBe(false); // Different units
    });

    test('should handle null/undefined inputs', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      
      expect(d1.exactlyEquals(null as any)).toBe(false);
      expect(d1.exactlyEquals(undefined as any)).toBe(false);
    });
  });

  describe('approximatelyEqualsForced', () => {
    test('should compare calendar vs fixed units with forced conversion', () => {
      const calendarDuration = Duration.from(1, TimeUnits.Years);
      const fixedDuration = Duration.from(365, TimeUnits.Days);
      const tolerance = Duration.from(1, TimeUnits.Days);
      
      // This should work with forced comparison (acknowledging approximation)
      expect(calendarDuration.approximatelyEqualsForced(fixedDuration, tolerance)).toBe(true);
    });

    test('should handle approximation differences', () => {
      const calendarDuration = Duration.from(1, TimeUnits.Months);
      const fixedDuration = Duration.from(30, TimeUnits.Days);
      const tolerance = Duration.from(2, TimeUnits.Days);
      
      // 1 month ≈ 30.436875 days, so this should be within 2-day tolerance
      expect(calendarDuration.approximatelyEqualsForced(fixedDuration, tolerance)).toBe(true);
    });

    test('should handle null/undefined inputs', () => {
      const d1 = Duration.from(1, TimeUnits.Hours);
      const tolerance = Duration.from(1, TimeUnits.Minutes);
      
      expect(d1.approximatelyEqualsForced(null as any, tolerance)).toBe(false);
      expect(d1.approximatelyEqualsForced(undefined as any, tolerance)).toBe(false);
      expect(d1.approximatelyEqualsForced(d1, null as any)).toBe(false);
      expect(d1.approximatelyEqualsForced(d1, undefined as any)).toBe(false);
    });
  });

  describe('helper methods', () => {
    test('hasCalendarUnits should detect calendar units', () => {
      const withCalendar = Duration.from(1, TimeUnits.Years);
      const withoutCalendar = Duration.from(1, TimeUnits.Days);
      
      expect(withCalendar.hasCalendarUnits()).toBe(true);
      expect(withoutCalendar.hasCalendarUnits()).toBe(false);
      
      const withMonths = Duration.from(6, TimeUnits.Months);
      expect(withMonths.hasCalendarUnits()).toBe(true);
    });
  });
});

describe('DateTime Comparison Methods', () => {
  describe('approximatelyEquals', () => {
    test('should return true for DateTimes within tolerance', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00Z')!;
      const dt2 = DateTime.from('2024-01-15T10:30:01Z')!;
      const tolerance = Duration.from(2, TimeUnits.Seconds);
      
      expect(dt1.approximatelyEquals(dt2, tolerance)).toBe(true);
    });

    test('should return false for DateTimes outside tolerance', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00Z')!;
      const dt2 = DateTime.from('2024-01-15T10:30:10Z')!;
      const tolerance = Duration.from(5, TimeUnits.Seconds);
      
      expect(dt1.approximatelyEquals(dt2, tolerance)).toBe(false);
    });

    test('should handle different timezones correctly', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00Z')!;
      const dt2 = DateTime.from('2024-01-15T11:30:00+01:00')!; // Same moment, different timezone
      const tolerance = Duration.from(1, TimeUnits.Seconds);
      
      expect(dt1.approximatelyEquals(dt2, tolerance)).toBe(true);
    });

    test('should handle millisecond precision', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00.000Z')!;
      const dt2 = DateTime.from('2024-01-15T10:30:00.500Z')!;
      const tolerance = Duration.from(600, TimeUnits.Milliseconds);
      
      expect(dt1.approximatelyEquals(dt2, tolerance)).toBe(true);
      
      const smallTolerance = Duration.from(400, TimeUnits.Milliseconds);
      expect(dt1.approximatelyEquals(dt2, smallTolerance)).toBe(false);
    });

    test('should handle null/undefined inputs', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00Z')!;
      const tolerance = Duration.from(1, TimeUnits.Seconds);
      
      expect(dt1.approximatelyEquals(null as any, tolerance)).toBe(false);
      expect(dt1.approximatelyEquals(undefined as any, tolerance)).toBe(false);
      expect(dt1.approximatelyEquals(dt1, null as any)).toBe(false);
      expect(dt1.approximatelyEquals(dt1, undefined as any)).toBe(false);
    });

    test('should handle calendar unit tolerance correctly', () => {
      const dt1 = DateTime.from('2024-01-15T10:30:00Z')!;
      const dt2 = DateTime.from('2024-01-15T10:30:01Z')!;
      const calendarTolerance = Duration.from(1, TimeUnits.Months);
      
      // Should convert calendar units to milliseconds for comparison
      expect(dt1.approximatelyEquals(dt2, calendarTolerance)).toBe(true);
    });
  });
});

describe('Error Messages', () => {
  test('MixedUnitComparisonError should provide helpful messages', () => {
    const calendarDuration = Duration.from(1, TimeUnits.Years);
    const fixedDuration = Duration.from(365, TimeUnits.Days);
    const tolerance = Duration.from(1, TimeUnits.Days);
    
    try {
      calendarDuration.approximatelyEquals(fixedDuration, tolerance);
      expect.fail('Should have thrown MixedUnitComparisonError');
    } catch (error) {
      expect(error).toBeInstanceOf(MixedUnitComparisonError);
      expect(error.message).toContain('calendar units');
      expect(error.message).toContain('fixed units');
      expect(error.suggestion).toContain('asApproximate');
    }
  });

  test('Calendar tolerance error should be helpful', () => {
    const d1 = Duration.from(1, TimeUnits.Days);
    const d2 = Duration.from(2, TimeUnits.Days);
    const calendarTolerance = Duration.from(1, TimeUnits.Months);
    
    try {
      d1.approximatelyEquals(d2, calendarTolerance);
      expect.fail('Should have thrown MixedUnitComparisonError');
    } catch (error) {
      expect(error).toBeInstanceOf(MixedUnitComparisonError);
      expect(error.message).toContain('fixed unit');
      expect(error.suggestion).toContain('TimeUnits.Days');
    }
  });
}); 
