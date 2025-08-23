// These tests ensure the API surfaces the correct types for IDE support and compiler safety.

import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { TimeUnit } from "../src/types";
import { Duration } from "../src/duration";

// Type assertion helpers for compile-time type checking
function assertType<T>(value: T): T {
  return value;
}

function assertReturnType<T, U extends T>(fn: () => T): U {
  return fn() as U;
}

describe("Chronos Type Inference Tests", () => {
  test("DateTime.now() returns DateTime", () => {
    const dt = DateTime.now();
    // Compile-time type check: dt should be of type DateTime
    const typedDt: DateTime = assertType(dt);
    expect(typedDt).toBeInstanceOf(DateTime);
  });

  test(".add() returns DateTime", () => {
    const dt = DateTime.now();
    const next = dt.add(3, TimeUnit.Days);
    // Compile-time type check: next should be of type DateTime
    const typedNext: DateTime = assertType(next);
    expect(typedNext).toBeInstanceOf(DateTime);
  });

  test(".diff() returns Duration or number depending on overload", () => {
    const dt = DateTime.now();
    const other = DateTime.now();
    
    // Test Duration return type
    const diffDuration = dt.diff(other);
    const typedDiffDuration: Duration = assertType(diffDuration);
    expect(typedDiffDuration).toBeInstanceOf(Duration);
    
    // Test number return type
    const diffInDays = dt.diff(other, TimeUnit.Days);
    const typedDiffInDays: number = assertType(diffInDays);
    expect(typeof typedDiffInDays).toBe('number');
  });

  test(".format() returns string", () => {
    const dt = DateTime.now();
    const s = dt.format("YYYY-MM-DD");
    // Compile-time type check: s should be of type string
    const typedS: string = assertType(s);
    expect(typeof typedS).toBe('string');
  });

  test(".recur().get() returns DateTime[]", () => {
    const dt = DateTime.now();
    const dates = dt.recur(1, TimeUnit.Weeks).get(5);
    // Compile-time type check: dates should be of type DateTime[]
    const typedDates: DateTime[] = assertType(dates);
    expect(Array.isArray(typedDates)).toBe(true);
    expect(typedDates[0]).toBeInstanceOf(DateTime);
  });

  test(".toISOString() returns string", () => {
    const dt = DateTime.now();
    const isoString = dt.toISOString();
    // Compile-time type check: isoString should be of type string
    const typedIsoString: string = assertType(isoString);
    expect(typeof typedIsoString).toBe('string');
  });

  test("Parsing results can be null", () => {
    const parsed = DateTime.parse("not a date");
    // Compile-time type check: parsed should be of type DateTime | null
    const typedParsed: DateTime | null = assertType(parsed);
    expect(typedParsed).toBeNull();
  });

  test("DateTime.from() can return null", () => {
    const parsed = DateTime.from("invalid date");
    // Compile-time type check: parsed should be of type DateTime | null
    const typedParsed: DateTime | null = assertType(parsed);
    expect(typedParsed).toBeNull();
  });

  test("Duration.from() returns Duration", () => {
    const duration = Duration.from(5, TimeUnit.Days);
    // Compile-time type check: duration should be of type Duration
    const typedDuration: Duration = assertType(duration);
    expect(typedDuration).toBeInstanceOf(Duration);
  });

  test("Duration.as() returns number", () => {
    const duration = Duration.from(5, TimeUnit.Days);
    const hours = duration.as(TimeUnit.Hours);
    // Compile-time type check: hours should be of type number
    const typedHours: number = assertType(hours);
    expect(typeof typedHours).toBe('number');
  });
});
