import { describe, test, expect } from 'vitest';
import { Duration } from '../src/duration';
import { TimeUnit } from '../src/types';

describe('Duration', () => {
  describe('Basic Duration Creation', () => {
    test('should create duration from value and unit', () => {
      const duration = Duration.from(5, TimeUnit.Days);
      expect(duration.getDays()).toBe(5);
    });

    test('should handle different time units', () => {
      const milliseconds = Duration.from(1000, TimeUnit.Milliseconds);
      const seconds = Duration.from(60, TimeUnit.Seconds);
      const minutes = Duration.from(30, TimeUnit.Minutes);
      const hours = Duration.from(12, TimeUnit.Hours);
      const days = Duration.from(7, TimeUnit.Days);
      const weeks = Duration.from(2, TimeUnit.Weeks);
      const months = Duration.from(6, TimeUnit.Months);
      const years = Duration.from(3, TimeUnit.Years);

      expect(milliseconds.getMilliseconds()).toBe(1000);
      expect(seconds.getSeconds()).toBe(60);
      expect(minutes.getMinutes()).toBe(30);
      expect(hours.getHours()).toBe(12);
      expect(days.getDays()).toBe(7);
      expect(weeks.getWeeks()).toBe(2);
      expect(months.getMonths()).toBe(6);
      expect(years.getYears()).toBe(3);
    });

    test('should format durations correctly', () => {
      expect(Duration.from(1, TimeUnit.Seconds).format()).toBe('1 second');
      expect(Duration.from(2, TimeUnit.Seconds).format()).toBe('2 seconds');
      expect(Duration.from(1, TimeUnit.Minutes).format()).toBe('1 minute');
      expect(Duration.from(2, TimeUnit.Minutes).format()).toBe('2 minutes');
      expect(Duration.from(1, TimeUnit.Hours).format()).toBe('1 hour');
      expect(Duration.from(2, TimeUnit.Hours).format()).toBe('2 hours');
      expect(Duration.from(1, TimeUnit.Days).format()).toBe('1 day');
      expect(Duration.from(2, TimeUnit.Days).format()).toBe('2 days');
    });
  });

  describe('Duration Edge Cases', () => {
    test('should handle zero duration', () => {
      const zeroDuration = Duration.from(0, TimeUnit.Days);
      expect(zeroDuration.getDays()).toBe(0);
      expect(zeroDuration.as(TimeUnit.Hours)).toBe(0);
      expect(zeroDuration.as(TimeUnit.Minutes)).toBe(0);
      expect(zeroDuration.format()).toBe('0 milliseconds');
    });

    test('should handle negative durations', () => {
      const negativeDays = Duration.from(-5, TimeUnit.Days);
      const negativeHours = Duration.from(-12, TimeUnit.Hours);
      const negativeMinutes = Duration.from(-30, TimeUnit.Minutes);

      expect(negativeDays.getDays()).toBe(-5);
      expect(negativeHours.getHours()).toBe(-12);
      expect(negativeMinutes.getMinutes()).toBe(-30);

      // Format should handle negative durations
      expect(negativeDays.format()).toBe('-5 days');
      expect(negativeHours.format()).toBe('-12 hours');
      expect(negativeMinutes.format()).toBe('-30 minutes');
    });

    test('should handle negative calendar units', () => {
      const negativeYears = Duration.from(-2, TimeUnit.Years);
      const negativeMonths = Duration.from(-6, TimeUnit.Months);

      expect(negativeYears.getYears()).toBe(-2);
      expect(negativeMonths.getMonths()).toBe(-6);

      // Calendar units should preserve their original form
      expect(negativeYears.format()).toContain('year');
      expect(negativeMonths.format()).toContain('month');
    });

    test('should handle very large durations', () => {
      const largeMilliseconds = Duration.from(Number.MAX_SAFE_INTEGER, TimeUnit.Milliseconds);
      const largeDays = Duration.from(365000, TimeUnit.Days); // ~1000 years
      const largeYears = Duration.from(10000, TimeUnit.Years);

      expect(largeMilliseconds.getMilliseconds()).toBe(Number.MAX_SAFE_INTEGER);
      expect(largeDays.getDays()).toBe(365000);
      expect(largeYears.getYears()).toBe(10000);

      // Should not throw or return NaN
      expect(typeof largeMilliseconds.as(TimeUnit.Seconds)).toBe('number');
      expect(isNaN(largeMilliseconds.as(TimeUnit.Seconds))).toBe(false);
    });

    test('should handle very small durations', () => {
      const smallMilliseconds = Duration.from(1, TimeUnit.Milliseconds);
      const fractionalSeconds = Duration.from(0.1, TimeUnit.Seconds);
      const fractionalMinutes = Duration.from(0.5, TimeUnit.Minutes);

      expect(smallMilliseconds.getMilliseconds()).toBe(1);
      expect(fractionalSeconds.as(TimeUnit.Milliseconds)).toBe(100);
      expect(fractionalMinutes.as(TimeUnit.Seconds)).toBe(30);
    });

    test('should handle precision loss in conversions', () => {
      // Very large numbers may lose precision when converted
      const largeValue = 9007199254740991; // Close to MAX_SAFE_INTEGER
      const duration = Duration.from(largeValue, TimeUnit.Milliseconds);

      // Convert to larger unit and back
      const asYears = duration.as(TimeUnit.Years);
      const backToMs = Duration.from(asYears, TimeUnit.Years).as(TimeUnit.Milliseconds);

      // There may be precision loss, but it should be reasonable
      const precisionLoss = Math.abs(largeValue - backToMs);
      const relativeLoss = precisionLoss / largeValue;
      expect(relativeLoss).toBeLessThan(0.01); // Less than 1% loss
    });

    test('should handle mixed unit arithmetic', () => {
      const duration1 = Duration.from(1, TimeUnit.Years); // Calendar unit
      const duration2 = Duration.from(365, TimeUnit.Days); // Fixed unit
      
      const sum = duration1.add(duration2);
      const difference = duration1.subtract(duration2);

      // Results should be reasonable (may not be exact due to calendar vs fixed units)
      expect(sum.getYears()).toBeGreaterThan(1);
      expect(difference.getYears()).toBeLessThan(1);
    });

    test('should handle edge cases in as() method', () => {
      const duration = Duration.from(1, TimeUnit.Days);

      // Convert to all supported units
      expect(duration.as(TimeUnit.Milliseconds)).toBe(24 * 60 * 60 * 1000);
      expect(duration.as(TimeUnit.Seconds)).toBe(24 * 60 * 60);
      expect(duration.as(TimeUnit.Minutes)).toBe(24 * 60);
      expect(duration.as(TimeUnit.Hours)).toBe(24);
      expect(duration.as(TimeUnit.Days)).toBe(1);
      expect(duration.as(TimeUnit.Weeks)).toBeCloseTo(1/7, 5);

      // Calendar units should use approximations
      expect(duration.as(TimeUnit.Months)).toBeCloseTo(1/30.436875, 5);
      expect(duration.as(TimeUnit.Years)).toBeCloseTo(1/365.2425, 5);
    });

    test('should handle calendar unit edge cases', () => {
      const yearDuration = Duration.from(1, TimeUnit.Years);
      const monthDuration = Duration.from(1, TimeUnit.Months);

      // Calendar units should maintain their identity
      expect(yearDuration.getYears()).toBe(1);
      expect(yearDuration.getMonths()).toBe(0); // Only years, no months
      
      expect(monthDuration.getMonths()).toBe(1);
      expect(monthDuration.getYears()).toBe(0); // Only months, no years

      // But they should also have millisecond representations for compatibility
      expect(yearDuration.as(TimeUnit.Milliseconds)).toBeGreaterThan(0);
      expect(monthDuration.as(TimeUnit.Milliseconds)).toBeGreaterThan(0);
    });

    test('should handle fromMillisecondsWithCalendarUnits edge cases', () => {
      // Exactly 365 days should be treated as 1 year
      const exactYear = Duration.fromMillisecondsWithCalendarUnits(365 * 24 * 60 * 60 * 1000);
      expect(exactYear.getYears()).toBe(1);
      expect(exactYear.getDays()).toBe(0);

      // Less than 365 days should not be treated as calendar units
      const almostYear = Duration.fromMillisecondsWithCalendarUnits(364 * 24 * 60 * 60 * 1000);
      expect(almostYear.getYears()).toBe(0);
      expect(almostYear.getDays()).toBeGreaterThan(0);

      // Negative durations with small day counts should not be calendar units
      const negativeSmall = Duration.fromMillisecondsWithCalendarUnits(-30 * 24 * 60 * 60 * 1000);
      expect(negativeSmall.getYears()).toBe(0);
      expect(negativeSmall.getMonths()).toBe(0);
    });

    test('should handle extreme values in fromMillisecondsWithCalendarUnits', () => {
      // Very large positive values
      const veryLarge = Duration.fromMillisecondsWithCalendarUnits(10 * 365.2425 * 24 * 60 * 60 * 1000);
      expect(veryLarge.getYears()).toBeGreaterThan(0);

      // Very large negative values
      const veryLargeNegative = Duration.fromMillisecondsWithCalendarUnits(-10 * 365.2425 * 24 * 60 * 60 * 1000);
      expect(veryLargeNegative.as(TimeUnit.Years)).toBeLessThan(0);
    });

    test('should handle arithmetic with zero durations', () => {
      const duration = Duration.from(5, TimeUnit.Days);
      const zeroDuration = Duration.from(0, TimeUnit.Days);

      const sum = duration.add(zeroDuration);
      const difference = duration.subtract(zeroDuration);

      expect(sum.getDays()).toBe(5);
      expect(difference.getDays()).toBe(5);
    });

    test('should handle arithmetic resulting in zero', () => {
      const duration = Duration.from(5, TimeUnit.Days);
      const sameDuration = Duration.from(5, TimeUnit.Days);

      const difference = duration.subtract(sameDuration);
      expect(difference.getDays()).toBe(0);
      expect(difference.as(TimeUnit.Milliseconds)).toBe(0);
    });

    test('should handle fractional values correctly', () => {
      const halfDay = Duration.from(0.5, TimeUnit.Days);
      const oneAndHalfDays = Duration.from(1.5, TimeUnit.Days);

      expect(halfDay.as(TimeUnit.Hours)).toBe(12);
      expect(oneAndHalfDays.as(TimeUnit.Hours)).toBe(36);
      
      // Fractional values in calendar units
      const halfYear = Duration.from(0.5, TimeUnit.Years);
      expect(halfYear.getYears()).toBe(0.5);
    });

    test('should handle edge cases in format method', () => {
      // Very small durations
      const tiny = Duration.from(0.1, TimeUnit.Milliseconds);
      expect(tiny.format()).toContain('millisecond');

      // Mixed positive/negative in arithmetic
      const positive = Duration.from(10, TimeUnit.Days);
      const negative = Duration.from(-3, TimeUnit.Days);
      const result = positive.add(negative);
      expect(result.getDays()).toBe(7);
      expect(result.format()).toBe('7 days');
    });

    test('should handle invalid or edge case inputs', () => {
      // Infinity values
      const infiniteDuration = Duration.from(Infinity, TimeUnit.Days);
      expect(infiniteDuration.getDays()).toBe(Infinity);

      // NaN values
      const nanDuration = Duration.from(NaN, TimeUnit.Days);
      expect(isNaN(nanDuration.getDays())).toBe(true);

      // Very small floating point numbers
      const epsilon = Duration.from(Number.EPSILON, TimeUnit.Seconds);
      expect(epsilon.getSeconds()).toBe(Number.EPSILON);
    });

    test('should handle week conversions correctly', () => {
      const oneWeek = Duration.from(1, TimeUnit.Weeks);
      const sevenDays = Duration.from(7, TimeUnit.Days);

      expect(oneWeek.as(TimeUnit.Days)).toBe(7);
      expect(sevenDays.as(TimeUnit.Weeks)).toBe(1);

      // Week arithmetic
      const twoWeeks = oneWeek.add(oneWeek);
      expect(twoWeeks.as(TimeUnit.Days)).toBe(14);
    });

    test('should handle parse method edge cases', () => {
      // Valid inputs
      expect(Duration.parse('5 days')).not.toBeNull();
      expect(Duration.parse('1 year')).not.toBeNull();
      expect(Duration.parse('2 hours')).not.toBeNull();

      // Invalid inputs
      expect(Duration.parse('')).toBeNull();
      expect(Duration.parse('invalid')).toBeNull();
      expect(Duration.parse('5')).toBeNull(); // Missing unit
      expect(Duration.parse('days 5')).toBeNull(); // Wrong order
      expect(Duration.parse('5 xyz')).toBeNull(); // Invalid unit

      // Edge case inputs
      expect(Duration.parse('0 days')).not.toBeNull();
      expect(Duration.parse('-5 days')).not.toBeNull();
      expect(Duration.parse('5.5 hours')).not.toBeNull();
    });

    test('should handle chaining operations', () => {
      const duration = Duration.from(1, TimeUnit.Days)
        .add(Duration.from(12, TimeUnit.Hours))
        .subtract(Duration.from(30, TimeUnit.Minutes));

      // Should be 1 day + 12 hours - 30 minutes = 35.5 hours
      expect(duration.as(TimeUnit.Hours)).toBeCloseTo(35.5, 1);
    });

    test('should maintain precision in complex operations', () => {
      const d1 = Duration.from(1, TimeUnit.Years);
      const d2 = Duration.from(1, TimeUnit.Months);
      const d3 = Duration.from(1, TimeUnit.Days);

      const complex = d1.add(d2).add(d3);

      // Should preserve calendar units where possible
      expect(complex.getYears()).toBe(1);
      expect(complex.getMonths()).toBe(1);
      expect(complex.getDays()).toBeGreaterThan(0);
    });
  });

  describe('Duration Comparison and Equality', () => {
    test('should handle duration equality', () => {
      const d1 = Duration.from(24, TimeUnit.Hours);
      const d2 = Duration.from(1, TimeUnit.Days);

      // These should be equal in milliseconds
      expect(d1.as(TimeUnit.Milliseconds)).toBe(d2.as(TimeUnit.Milliseconds));
    });

    test('should handle calendar unit equality', () => {
      const d1 = Duration.from(1, TimeUnit.Years);
      const d2 = Duration.from(365, TimeUnit.Days);

      // These are approximately equal but not exactly due to leap years
      const diff = Math.abs(d1.as(TimeUnit.Days) - d2.as(TimeUnit.Days));
      expect(diff).toBeLessThan(1); // Less than 1 day difference
    });

    test('should handle negative duration comparisons', () => {
      const positive = Duration.from(5, TimeUnit.Days);
      const negative = Duration.from(-5, TimeUnit.Days);

      expect(positive.as(TimeUnit.Milliseconds)).toBeGreaterThan(0);
      expect(negative.as(TimeUnit.Milliseconds)).toBeLessThan(0);
    });
  });
}); 