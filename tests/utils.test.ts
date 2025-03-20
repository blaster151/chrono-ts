import { describe, test, expect } from "vitest";
import { isValidDate } from "../src/utils";

describe("Utils", () => {
  test("should correctly validate a date", () => {
    expect(isValidDate("2025-03-19")).toBe(true);
    expect(isValidDate("invalid date")).toBe(false);
    expect(isValidDate(1732166400000)).toBe(true); // Timestamp
  });

  test("should return false for invalid date types", () => {
    expect(isValidDate(null)).toBe(false);
    expect(isValidDate(undefined)).toBe(false);
    expect(isValidDate({})).toBe(false);
  });
});
