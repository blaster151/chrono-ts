import { describe, test, expect } from "vitest";
import { DateTime } from "../src/datetime";
import { RelativeUnit } from "../src/types";

describe("DateTime Recurrence", () => {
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
    const recurring = DateTime.from("2025-03-19")
      ?.recur(1, RelativeUnit.Seconds)
      .asAsyncIterable(1, 3);

    const results: string[] = [];
    if (recurring) {
      for await (const dt of recurring) {
        results.push(dt.format("YYYY-MM-DD HH:mm:ss"));
      }
    }

    expect(results.length).toBe(3);
    expect(results[0]).toBe("2025-03-19 00:00:00");
    expect(results[2]).toBe("2025-03-19 00:00:02");
  }, 1000);

  test("should return an empty array if no occurrences fit", () => {
    const recurring = DateTime.from("2025-03-19")
      ?.recur(1, RelativeUnit.Days)
      .until("2025-03-18") // Invalid range
      .get();

    expect(recurring).toEqual([]);
  });
});
