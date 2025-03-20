import { DateTime, TimeUnit } from "./datetime";

export class Recurrence {
  private start: DateTime;
  private interval: number;
  private unit: TimeUnit;
  private maxOccurrences?: number;
  private stopDate?: DateTime;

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

  // ✅ Generate all occurrences immediately
  get(): DateTime[] {
    let currentDate = this.start;
    let count = 0;
    const occurrences: DateTime[] = [];

    while (true) {
      if (this.maxOccurrences !== undefined && count >= this.maxOccurrences) break;
      if (this.stopDate && currentDate.date.getTime() > this.stopDate.date.getTime()) break;

      occurrences.push(currentDate);
      currentDate = currentDate.add(this.interval, this.unit);
      count++;
    }

    return occurrences;
  }

  // ✅ Streaming recurrence via async iterators
  async *asAsyncIterable(limit?: number): AsyncGenerator<DateTime> {
    let currentDate = this.start;
    let count = 0;

    while (true) {
      if (this.maxOccurrences !== undefined && count >= this.maxOccurrences) return;
      if (this.stopDate && currentDate.getTime() > this.stopDate.getTime()) return;
      if (limit !== undefined && count >= limit) return;

      yield currentDate;
      currentDate = currentDate.add(this.interval, this.unit);
      count++;
    }
  }
}
