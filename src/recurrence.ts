import { DateTime, TimeUnit } from "./datetime";
import { Interval } from "./interval";

export class Recurrence {

  private start: DateTime;
  private interval: number;
  private unit: TimeUnit;
  private maxOccurrences?: number;
  private stopDate?: DateTime;
  private filterInterval?: Interval;

  constructor(start: DateTime, interval: number, unit: TimeUnit, maxOccurrences?: number) {
    this.start = start;
    this.interval = interval;
    this.unit = unit;
    this.maxOccurrences = maxOccurrences;
  }

  until(endDate: string | Date): this {
    this.stopDate = DateTime.from(endDate);
    return this;
  }

    // ✅ Limit recurrence to a specific interval
    within(interval: Interval): this {
        this.filterInterval = interval;
        return this;
    }

  // ✅ Generate all occurrences immediately
  get(): DateTime[] {
    let currentDate = this.start;
    let count = 0;
    const occurrences: DateTime[] = [];

    while (true) {
      if (this.maxOccurrences !== undefined && count >= this.maxOccurrences) break;
      if (this.stopDate && currentDate.getTime() > this.stopDate.getTime()) break;

      occurrences.push(currentDate);
      currentDate = currentDate.add(this.interval, this.unit);
      count++;
    }

    return occurrences;
  }

  // ✅ Streaming recurrence via async iterators
  async *asAsyncIterable(tickRate: number = 10, limit?: number) {
    let currentDate = this.start;
    let count = 0;

    while (true) {
      if (this.maxOccurrences !== undefined && count >= this.maxOccurrences) return;
      if (this.stopDate && currentDate.getTime() > this.stopDate.getTime()) return;
      if (limit !== undefined && count >= limit) return;

      yield currentDate;
      await new Promise((resolve) => setTimeout(resolve, tickRate));
      currentDate = currentDate.add(this.interval, this.unit);
      count++;
    }
  }
}
