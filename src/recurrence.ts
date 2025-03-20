import { DateTime, TimeUnit } from "./datetime";
import { Interval } from "./interval";

export class Recurrence {

  private startDate: DateTime;
  private readonly interval: number;
  private readonly unit: TimeUnit;
  private maxOccurrences?: number;
  private currentDate: DateTime;
  private stopDate?: DateTime;
  private filterInterval?: Interval;

  constructor(startDate: DateTime, interval: number, unit: TimeUnit, maxOccurrences?: number) {
    this.startDate = startDate;
    this.interval = interval;
    this.unit = unit;
    this.maxOccurrences = maxOccurrences;
    this.currentDate = startDate;
  }

  starting(startDate: string | DateTime): Recurrence {
    const parsedDate = typeof startDate === 'string' ? DateTime.parse(startDate) : startDate;
    if (!parsedDate) {
      throw new Error('Invalid start date');
    }
    this.startDate = parsedDate;
    this.currentDate = parsedDate;
    return this;
  }

  next(): DateTime | null {
    if (this.maxOccurrences !== undefined && this.maxOccurrences <= 0) {
      return null;
    }

    const result = this.currentDate;
    this.currentDate = this.currentDate.add(this.interval, this.unit);

    if (this.maxOccurrences !== undefined) {
      this.maxOccurrences--;
    }

    return result;
  }

  hasNext(): boolean {
    return this.maxOccurrences === undefined || this.maxOccurrences > 0;
  }

  reset(): void {
    this.currentDate = this.startDate;
    if (this.maxOccurrences !== undefined) {
      this.maxOccurrences = this.maxOccurrences;
    }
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
    let currentDate = this.startDate;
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
    let currentDate = this.startDate;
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
