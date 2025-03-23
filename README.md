# chrono-ts

A TypeScript library for date and time manipulation, inspired by Moment.js but with a modern, immutable API.

## Features

- ✅ Immutable DateTime objects
- ✅ Parsing and formatting dates
- ✅ Date arithmetic (add/subtract)
- ✅ Duration calculations
- ✅ Relative time formatting (e.g., "2 hours ago", "in 3 days")
- ✅ Calendar time formatting (e.g., "today at 2:30", "tomorrow at 15:00")
- ✅ Internationalization support
- ✅ Timezone handling
- ✅ Recurrence patterns

## Installation

```bash
npm install chrono-ts
```

## Usage

```typescript
import { DateTime, TimeUnit } from 'chrono-ts';

// Create DateTime objects
const now = DateTime.now();
const future = now.add(2, TimeUnit.Hours);
const past = now.subtract(3, TimeUnit.Days);

// Format dates
console.log(now.format('YYYY-MM-DD HH:mm:ss')); // "2024-03-19 14:30:00"

// Relative time formatting
console.log(future.fromNow()); // "in 2 hours"
console.log(past.fromNow()); // "3 days ago"

// Calendar time formatting
console.log(future.calendar()); // "today at 16:30"

// Internationalization
console.log(future.fromNow({ locale: 'es' })); // "en 2 horas"
console.log(future.calendar({ locale: 'es' })); // "hoy a las 16:30"

// Recurrence patterns
const daily = now.recur(1, TimeUnit.Days);
const weekly = now.recur(1, TimeUnit.Weeks);
```

## API Reference

### DateTime

The main class for date and time manipulation.

#### Static Methods

- `now()`: Creates a DateTime object for the current date and time
- `from(input: string | number | Date)`: Creates a DateTime from a date string, timestamp, or Date object
- `parse(input: string, strict?: boolean)`: Parses a date string with flexible format support

#### Instance Methods

- `format(pattern: string)`: Formats the date according to the specified pattern
- `add(value: number, unit: TimeUnit)`: Returns a new DateTime with the specified amount added
- `subtract(value: number, unit: TimeUnit)`: Returns a new DateTime with the specified amount subtracted
- `diff(other: DateTime, unit?: TimeUnit)`: Returns the difference between two dates
- `fromNow(options?)`: Returns relative time from now
- `from(other: DateTime, options?)`: Returns relative time from another date
- `calendar(options?)`: Returns calendar time format
- `recur(interval: number, unit: TimeUnit)`: Creates a recurrence pattern

### TimeUnit

An enum representing different time units:

```typescript
enum TimeUnit {
  Milliseconds = "milliseconds",
  Seconds = "seconds",
  Minutes = "minutes",
  Hours = "hours",
  Days = "days",
  Weeks = "weeks",
  Months = "months",
  Years = "years"
}
```

## UTC Inference Rule

When performing operations between DateTime objects with different UTC settings, the result inherits the UTC setting from the left-hand side (LHS) of the operation. This ensures predictable behavior and avoids implicit timezone mismatches.

For example:

```typescript
const a = DateTime.from("2024-03-19T12:00:00Z", true);  // UTC
const b = DateTime.from("2024-03-01T00:00:00", false);  // Local
const result = a.add(b);
// result.isUTC === true ✅
```

This rule applies to all operations:
- Addition (`add()`)
- Subtraction (`subtract()`)
- Duration calculations
- Business day calculations

The rule ensures that:
1. The timezone context is preserved from the primary DateTime object
2. Operations remain consistent and predictable
3. Timezone mismatches are avoided

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT
