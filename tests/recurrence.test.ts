import { describe, test, expect, vi, afterEach } from "vitest";
import { DateTime } from "../src/datetime";
import { RelativeUnit } from "../src/types";

describe("DateTime Recurrence", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("should generate correct recurring dates", () => {
    const recurring = DateTime.from("2025-03-19")?.recur(1, RelativeUnit.Days, 3).get();
    expect(recurring?.map(dt => dt.format("YYYY-MM-DD"))).toEqual([
      "2025-03-19",
      "2025-03-20",
      "2025-03-21"
    ]);
  });

  test("should stop recurrence at a specific date", () => {
    const recurring = DateTime.from("2025-03-19")
      ?.recur(1, RelativeUnit.Days)
      .until("2025-03-21")
      .get();

    expect(recurring?.map(dt => dt.format("YYYY-MM-DD"))).toEqual([
      "2025-03-19",
      "2025-03-20",
      "2025-03-21"
    ]);
  });

  test("should stream recurrence dynamically", async () => {
    vi.useFakeTimers();
    
    const recurring = DateTime.from("2025-03-19")
      ?.recur(1, RelativeUnit.Seconds)
      .asAsyncIterable(1000, 3);

    const results: string[] = [];
    if (recurring) {
      const iterator = recurring[Symbol.asyncIterator]();
      try {
        for (let i = 0; i < 3; i++) {
          const nextPromise = iterator.next();
          vi.runAllTimers(); // Run all pending timers
          const { done, value } = await nextPromise;
          if (done) break;
          results.push(value.format("YYYY-MM-DD HH:mm:ss"));
        }
      } finally {
        await iterator.return?.({ done: true });
      }
    }

    expect(results.length).toBe(3);
    expect(results[0]).toBe("2025-03-19 00:00:00");
    expect(results[2]).toBe("2025-03-19 00:00:02");
  }, 10000);

  test("should return an empty array if no occurrences fit", () => {
    const recurring = DateTime.from("2025-03-19")
      ?.recur(1, RelativeUnit.Days)
      .until("2025-03-18") // Invalid range
      .get();

    expect(recurring).toEqual([]);
  });
});
