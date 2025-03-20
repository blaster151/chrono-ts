import { describe, it, expect } from "vitest";
import { DateTime, TimeUnit } from "../src/datetime";

describe("DateTime Relative Time Formatting", () => {
  it("should format relative time from now", () => {
    const now = DateTime.now();
    const future = now.add(2, TimeUnit.Hours);
    const past = now.subtract(3, TimeUnit.Days);

    expect(future.fromNow()).toMatch(/in 2 hours/);
    expect(past.fromNow()).toMatch(/3 days ago/);
  });

  it("should format relative time between two dates", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-19T12:00:00Z");

    expect(dt1.from(dt2)).toMatch(/in 2 hours/);
    expect(dt2.from(dt1)).toMatch(/2 hours ago/);
  });

  it("should support different styles", () => {
    const now = DateTime.now();
    const future = now.add(1, TimeUnit.Hours);

    expect(future.fromNow({ style: "long" })).toMatch(/in 1 hour/);
    expect(future.fromNow({ style: "short" })).toMatch(/in 1 hr/);
    expect(future.fromNow({ style: "narrow" })).toMatch(/1h/);
  });

  it("should format calendar time", () => {
    const now = DateTime.now();
    const tomorrow = now.add(1, TimeUnit.Days);
    const yesterday = now.subtract(1, TimeUnit.Days);
    const nextWeek = now.add(6, TimeUnit.Days);

    expect(now.calendar()).toMatch(/today at/);
    expect(tomorrow.calendar()).toMatch(/tomorrow at/);
    expect(yesterday.calendar()).toMatch(/yesterday at/);
    expect(nextWeek.calendar()).toMatch(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/);
  });

  it("should support different locales", () => {
    const now = DateTime.now();
    const future = now.add(1, TimeUnit.Days);

    // Test with Spanish locale
    expect(future.fromNow({ locale: "es" })).toMatch(/mañana|en 1 día/);
    expect(future.calendar({ locale: "es" })).toMatch(/mañana a las/);

    // Test with French locale
    expect(future.fromNow({ locale: "fr" })).toMatch(/dans 1 jour|demain/);
  });

  it("should handle to/toNow methods", () => {
    const dt1 = DateTime.from("2025-03-19T14:00:00Z");
    const dt2 = DateTime.from("2025-03-19T12:00:00Z");

    expect(dt2.toNow()).toMatch(/ago|in/);
    expect(dt2.to(dt1)).toMatch(/in 2 hours/);
  });

  it("should choose appropriate units based on difference", () => {
    const now = DateTime.now();
    
    expect(now.add(30, TimeUnit.Seconds).fromNow()).toMatch(/seconds/);
    expect(now.add(45, TimeUnit.Minutes).fromNow()).toMatch(/minutes/);
    expect(now.add(5, TimeUnit.Hours).fromNow()).toMatch(/hours/);
    expect(now.add(3, TimeUnit.Days).fromNow()).toMatch(/days/);
    expect(now.add(2, TimeUnit.Months).fromNow()).toMatch(/months/);
    expect(now.add(1, TimeUnit.Years).fromNow()).toMatch(/year/);
  });
}); 