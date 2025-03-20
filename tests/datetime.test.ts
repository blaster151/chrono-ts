import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { DateTime, TimeUnit, RelativeUnit, RelativeCutoff } from "../src/datetime";

describe("DateTime Core Functionality", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-19T12:00:00Z')); // Tuesday
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("should create a DateTime instance using now()", () => {
    const dt = DateTime.now();
    expect(dt).toBeInstanceOf(DateTime);
    expect(dt.format("YYYY")).toMatch(/^\d{4}$/); // Should be a valid year
  });

  test("should create a DateTime instance from a string", () => {
    const dt = DateTime.from("2025-03-19T14:00:00Z");
    expect(dt.format("YYYY-MM-DD HH:mm:ss")).toBe("2025-03-19 14:00:00");
  });

  test("should create a DateTime instance from a timestamp", () => {
    const timestamp = 1732166400000; // 2025-03-19T14:00:00Z in ms
    const dt = DateTime.from(timestamp);
    expect(dt.format("YYYY-MM-DD HH:mm:ss")).toBe("2025-03-19 14:00:00");
  });

  test("should format dates correctly", () => {
    const dt = DateTime.from("2025-03-19T14:00:00Z");
    expect(dt.format("YYYY-MM-DD")).toBe("2025-03-19");
    expect(dt.format("HH:mm:ss")).toBe("14:00:00");
  });

  test("should add time correctly", () => {
    const dt = DateTime.from("2025-03-19T14:00:00Z").add(1, TimeUnit.Days);
    expect(dt.format("YYYY-MM-DD")).toBe("2025-03-20");
  });

  test("should subtract time correctly", () => {
    const dt = DateTime.from("2025-03-19T14:00:00Z").subtract(2, TimeUnit.Hours);
    expect(dt.format("HH:mm:ss")).toBe("12:00:00");
  });

  test("should calculate differences correctly", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-18T14:00:00Z");
    expect(dt1.diff(dt2, TimeUnit.Days)).toBe(1);
  });

  test("should parse relative dates correctly", () => {
    const yesterday = DateTime.parse("yesterday");
    const tomorrow = DateTime.parse("tomorrow");

    expect(yesterday).not.toBeNull();
    expect(tomorrow).not.toBeNull();
  });

  test("should reject invalid dates", () => {
    expect(DateTime.parseStrict("random text")).toBeNull();
  });
});

describe('DateTime', () => {
  describe('Strict Parsing', () => {
    test('should parse ISO dates', () => {
      expect(DateTime.parseISO('2024-03-19')).not.toBeNull();
      expect(DateTime.parseISO('2024-03-19T12:00:00Z')).not.toBeNull();
      expect(DateTime.parseISO('2024-03-19T12:00:00.000Z')).not.toBeNull();
      expect(DateTime.parseISO('invalid')).toBeNull();
    });

    test('should parse RFC2822 dates', () => {
      expect(DateTime.parseRFC2822('Tue, 19 Mar 2024 12:00:00 GMT')).not.toBeNull();
      expect(DateTime.parseRFC2822('19 Mar 2024 12:00:00 GMT')).not.toBeNull();
      expect(DateTime.parseRFC2822('invalid')).toBeNull();
    });

    test('should parse SQL dates', () => {
      expect(DateTime.parseSQL('2024-03-19')).not.toBeNull();
      expect(DateTime.parseSQL('2024-03-19 12:00:00')).not.toBeNull();
      expect(DateTime.parseSQL('2024-03-19 12:00:00.000')).not.toBeNull();
      expect(DateTime.parseSQL('invalid')).toBeNull();
    });
  });

  describe('Week Functions', () => {
    test('should get correct week number', () => {
      const dt = DateTime.from('2024-03-19'); // Week 12 of 2024
      expect(dt.weekNumber()).toBe(12);
    });

    test('should get correct week year', () => {
      const dt = DateTime.from('2024-01-01');
      expect(dt.weekYear()).toBe(2024);
      
      // Edge case: last days of year might belong to week 1 of next year
      const lastDay = DateTime.from('2024-12-31');
      expect(lastDay.weekYear()).toBe(2025);
    });

    test('should identify weekends', () => {
      const tuesday = DateTime.from('2024-03-19');
      const saturday = DateTime.from('2024-03-23');
      const sunday = DateTime.from('2024-03-24');

      expect(tuesday.isWeekend()).toBe(false);
      expect(saturday.isWeekend()).toBe(true);
      expect(sunday.isWeekend()).toBe(true);
    });

    test('should add business days correctly', () => {
      const tuesday = DateTime.from('2024-03-19');
      
      // Adding 1 business day on Tuesday -> Wednesday
      expect(tuesday.addBusinessDays(1).format('YYYY-MM-DD')).toBe('2024-03-20');
      
      // Adding 3 business days on Tuesday -> Friday
      expect(tuesday.addBusinessDays(3).format('YYYY-MM-DD')).toBe('2024-03-22');
      
      // Adding 5 business days on Tuesday -> Next Tuesday
      expect(tuesday.addBusinessDays(5).format('YYYY-MM-DD')).toBe('2024-03-26');

      // Subtracting business days
      expect(tuesday.addBusinessDays(-1).format('YYYY-MM-DD')).toBe('2024-03-18');
    });
  });

  describe('fromNow', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-03-19T12:00:00Z')); // Tuesday
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('should handle basic relative times', () => {
      const past = DateTime.from('2024-03-17T10:00:00Z');
      const future = DateTime.from('2024-03-21T14:00:00Z');

      expect(past.fromNow()).toBe('2 days ago');
      expect(future.fromNow()).toBe('in 2 days');
    });

    test('should support custom granularity', () => {
      const dt = DateTime.from('2024-03-17T10:00:00Z');
      expect(dt.fromNow({ granularity: 'd h' })).toBe('2 days 2 hours ago');
      expect(dt.fromNow({ granularity: 'w d' })).toBe('2 days ago');
      expect(dt.fromNow({ granularity: 'h m' })).toBe('50 hours 0 minutes ago');
    });

    test('should support cutoffs', () => {
      const yesterday = DateTime.from('2024-03-18T12:00:00Z');
      const lastWeek = DateTime.from('2024-03-12T12:00:00Z');
      const justNow = DateTime.from('2024-03-19T11:59:40Z');

      expect(yesterday.fromNow({ cutoff: RelativeCutoff.Yesterday })).toBe('yesterday');
      expect(lastWeek.fromNow({ cutoff: RelativeCutoff.LastWeek })).toBe('last week');
      expect(justNow.fromNow({ cutoff: RelativeCutoff.MomentAgo })).toBe('a moment ago');
    });

    test('should support specific units', () => {
      const dt = DateTime.from('2024-03-17T10:00:00Z');
      expect(dt.fromNow({ unit: RelativeUnit.Hours })).toBe('50 hours ago');
      expect(dt.fromNow({ unit: RelativeUnit.Days })).toBe('2 days ago');
      expect(dt.fromNow({ unit: RelativeUnit.Weeks })).toBe('0 weeks ago');
    });

    test('should handle very short durations', () => {
      const almostNow = DateTime.from('2024-03-19T11:59:50Z');
      expect(almostNow.fromNow()).toBe('a few seconds ago');
    });

    test('should handle very long durations', () => {
      const longAgo = DateTime.from('2020-03-19T12:00:00Z');
      expect(longAgo.fromNow()).toBe('4 years ago');
    });

    test('should handle singular vs plural units', () => {
      const oneDay = DateTime.from('2024-03-18T12:00:00Z');
      const twoDays = DateTime.from('2024-03-17T12:00:00Z');

      expect(oneDay.fromNow()).toBe('a day ago');
      expect(twoDays.fromNow()).toBe('2 days ago');
    });
  });

  describe('SQL Date Parsing', () => {
    beforeEach(() => {
      // Reset the cached format before each test
      // @ts-ignore - accessing private static property for testing
      DateTime.lastSuccessfulSQLFormat = null;
    });

    describe('Basic Format Support', () => {
      test('should parse standard SQL formats', () => {
        const dt1 = DateTime.fromSQL('2024-03-19 12:34:56');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        const dt2 = DateTime.fromSQL('2024-03-19 12:34:56.789');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss.SSS')).toBe('2024-03-19 12:34:56.789');

        const dt3 = DateTime.fromSQL('2024-03-19');
        expect(dt3?.format('YYYY-MM-DD')).toBe('2024-03-19');
      });

      test('should parse ISO-style formats', () => {
        const dt1 = DateTime.fromSQL('2024-03-19T12:34:56Z');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        const dt2 = DateTime.fromSQL('2024-03-19T12:34:56.123Z');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss.SSS')).toBe('2024-03-19 12:34:56.123');

        const dt3 = DateTime.fromSQL('2024-03-19T12:34:56.1234567Z');
        expect(dt3?.format('YYYY-MM-DD HH:mm:ss.SSS')).toBe('2024-03-19 12:34:56.123');
      });

      test('should parse SQL Server Compact format', () => {
        const dt1 = DateTime.fromSQL('20240319 123456');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        const dt2 = DateTime.fromSQL('20240319123456');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');
      });

      test('should parse Oracle format', () => {
        const dt1 = DateTime.fromSQL('19-MAR-24 02.30.00 PM');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 14:30:00');

        const dt2 = DateTime.fromSQL('19-MAR-24 12.30.00 AM');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 00:30:00');

        const dt3 = DateTime.fromSQL('19-mar-24 02.30.00 pm');
        expect(dt3?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 14:30:00');
      });
    });

    describe('Format Caching Behavior', () => {
      test('should cache and reuse ISO format', () => {
        const dt1 = DateTime.fromSQL('2024-03-19T12:34:56Z');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        // @ts-ignore - accessing private static property for testing
        expect(DateTime.lastSuccessfulSQLFormat?.type).toBe('iso');

        // Should use cached format for subsequent ISO strings
        const dt2 = DateTime.fromSQL('2024-03-20T15:45:30Z');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-20 15:45:30');
      });

      test('should cache and reuse standard format', () => {
        const dt1 = DateTime.fromSQL('2024-03-19 12:34:56');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        // @ts-ignore - accessing private static property for testing
        expect(DateTime.lastSuccessfulSQLFormat?.type).toBe('standard');

        // Should use cached format for subsequent standard format strings
        const dt2 = DateTime.fromSQL('2024-03-20 15:45:30');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-20 15:45:30');
      });

      test('should update cache when format changes', () => {
        // First use standard format
        const dt1 = DateTime.fromSQL('2024-03-19 12:34:56');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');
        // @ts-ignore - accessing private static property for testing
        expect(DateTime.lastSuccessfulSQLFormat?.type).toBe('standard');

        // Then use Oracle format
        const dt2 = DateTime.fromSQL('19-MAR-24 02.30.00 PM');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 14:30:00');
        // @ts-ignore - accessing private static property for testing
        expect(DateTime.lastSuccessfulSQLFormat?.type).toBe('oracle');
      });

      test('should fallback to other formats if cached format fails', () => {
        // First use standard format
        const dt1 = DateTime.fromSQL('2024-03-19 12:34:56');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:34:56');

        // Try Oracle format - should work despite different cached format
        const dt2 = DateTime.fromSQL('19-MAR-24 02.30.00 PM');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 14:30:00');
      });
    });

    describe('Edge Cases and Error Handling', () => {
      test('should handle invalid formats', () => {
        expect(DateTime.fromSQL('')).toBeNull();
        expect(DateTime.fromSQL('invalid')).toBeNull();
        expect(DateTime.fromSQL('2024/03/19')).toBeNull();
        expect(DateTime.fromSQL('2024-03-19 12:34')).toBeNull();
        expect(DateTime.fromSQL('19-FOO-24 02.30.00 PM')).toBeNull();
      });

      test('should handle edge cases', () => {
        // Extended millisecond precision
        const dt1 = DateTime.fromSQL('2024-03-19 12:34:56.1234567');
        expect(dt1?.format('YYYY-MM-DD HH:mm:ss.SSS')).toBe('2024-03-19 12:34:56.123');

        // Oracle format edge cases
        const dt2 = DateTime.fromSQL('19-MAR-24 12.00.00 PM');
        expect(dt2?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 12:00:00');

        const dt3 = DateTime.fromSQL('19-MAR-24 12.00.00 AM');
        expect(dt3?.format('YYYY-MM-DD HH:mm:ss')).toBe('2024-03-19 00:00:00');
      });

      test('should handle boundary dates', () => {
        // Year 2000
        expect(DateTime.fromSQL('2000-01-01 00:00:00')?.format('YYYY-MM-DD HH:mm:ss'))
          .toBe('2000-01-01 00:00:00');

        // Leap year
        expect(DateTime.fromSQL('2024-02-29 23:59:59')?.format('YYYY-MM-DD HH:mm:ss'))
          .toBe('2024-02-29 23:59:59');

        // Year 9999
        expect(DateTime.fromSQL('9999-12-31 23:59:59')?.format('YYYY-MM-DD HH:mm:ss'))
          .toBe('9999-12-31 23:59:59');
      });
    });
  });
});
