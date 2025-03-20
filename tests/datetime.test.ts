import { describe, test, expect } from "vitest";
import { DateTime, TimeUnit } from "../src/datetime";

describe("DateTime Core Functionality", () => {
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
