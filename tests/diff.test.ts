import { describe, test, expect } from "vitest";
import { DateTime, TimeUnit, Duration } from "../src/datetime";

describe("DateTime.diff()", () => {
  test("should return a Duration when no unit is provided", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-18T14:00:00Z");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    const duration = dt1!.diff(dt2!);
    expect(duration).toBeInstanceOf(Duration);
    expect(duration.format()).toBe("1 day");
  });

  test("should return the correct difference in days", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-18T14:00:00Z");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt1!.diff(dt2!, TimeUnit.Days)).toBe(1);
    expect(dt2!.diff(dt1!, TimeUnit.Days)).toBe(-1); // Negative difference
  });

  test("should return the correct difference in hours", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-19T10:00:00Z");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt1!.diff(dt2!, TimeUnit.Hours)).toBe(4);
    expect(dt2!.diff(dt1!, TimeUnit.Hours)).toBe(-4);
  });

  test("should return the correct difference in minutes", () => {
    const dt1 = DateTime.from("2025-03-19T14:30:00Z");
    const dt2 = DateTime.from("2025-03-19T14:00:00Z");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt1!.diff(dt2!, TimeUnit.Minutes)).toBe(30);
    expect(dt2!.diff(dt1!, TimeUnit.Minutes)).toBe(-30);
  });

  test("should handle leap year correctly", () => {
    const dt1 = DateTime.from("2024-02-29T12:00:00Z"); // Leap year day
    const dt2 = DateTime.from("2025-02-28T12:00:00Z"); // Non-leap year
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt2!.diff(dt1!, TimeUnit.Days)).toBe(365); // 2025 is not a leap year
  });

  test("should handle daylight saving time correctly", () => {
    const dt1 = DateTime.from("2025-03-09T01:00:00-08:00"); // Just before DST change in US
    const dt2 = DateTime.from("2025-03-09T03:00:00-07:00"); // DST kicks in, skipping 2 AM
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt2!.diff(dt1!, TimeUnit.Hours)).toBe(1); // 1-hour difference despite 2-hour clock jump
  });

  test("should return correct milliseconds difference", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00.500Z");
    const dt2 = DateTime.from("2025-03-19T14:00:00.000Z");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();

    expect(dt1!.diff(dt2!, TimeUnit.Milliseconds)).toBe(500);
  });
}); 