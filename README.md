🧪 **Pre-release Notice**

chrono-ts is currently in 0.x and the API may change as features stabilize. We welcome feedback and contributions!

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
- ✅ CRON expression support (parse, create, humanize)
- ✅ Multi-dialect CRON (5, 6, 7-field formats)
- ✅ Bidirectional CRON conversion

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

// CRON expressions
const dailyAt9AM = now.fromCron("0 9 * * *");
const weekdayMorning = now.fromCron("0 9 * * 1-5");
console.log(dailyAt9AM.humanize()); // "Every day at 9:00 AM"
console.log(weekdayMorning.toCron()); // "0 9 * * 1-5"

// Natural Language Parsing
console.log(DateTime.parse("yesterday")); // Yesterday
console.log(DateTime.parse("tomorrow")); // Tomorrow
console.log(DateTime.parse("next week")); // Next week
console.log(DateTime.parse("last week")); // Last week
console.log(DateTime.parse("next Monday")); // Next Monday
console.log(DateTime.parse("last Friday")); // Last Friday
console.log(DateTime.parse("2024-03-19")); // ISO date
console.log(DateTime.parse("03/19/2024")); // US format
console.log(DateTime.parse("19/03/2024")); // European format

// Note: Fuzzy expressions like "about 3 days ago" are for OUTPUT only
// (in fromNow(), toRelative(), etc.) not for input parsing

## Recurrence Patterns

The recurrence feature allows you to generate sequences of dates based on various patterns. This is useful for scheduling, calendar applications, and business logic that requires recurring events.

### Basic Usage

```typescript
import { DateTime, TimeUnit } from 'chrono-ts';

// Create a daily recurrence starting from today
const startDate = DateTime.from("2024-03-19");
const dailyRecurrence = startDate.recur(1, TimeUnit.Days);

// Get the next 5 occurrences (two equivalent ways)
const next5Days = dailyRecurrence.times(5).get();
// Or use the shorter syntax:
const next5Days = dailyRecurrence.get(5);
// Returns: [2024-03-19, 2024-03-20, 2024-03-21, 2024-03-22, 2024-03-23]

// Recur until a specific date
const untilDate = DateTime.from("2024-03-25");
const limitedRecurrence = startDate.recur(1, TimeUnit.Days).until(untilDate);
const dates = limitedRecurrence.get();
// Returns dates from 2024-03-19 to 2024-03-25
```

### Common Use Cases

#### 1. Weekly Meetings
```typescript
// Every Monday at 9 AM
const mondayMeetings = DateTime.from("2024-03-18 09:00:00")
  .recur(1, TimeUnit.Weeks)
  .onWeekday("monday")
  .times(10); // Next 10 meetings

const meetingDates = mondayMeetings.get();
// Or use the shorter syntax:
const meetingDates = mondayMeetings.get(10);
```

#### 2. Business Day Operations
```typescript
// Every business day (Monday-Friday)
const businessDays = DateTime.from("2024-03-19")
  .recur(1, TimeUnit.Days)
  .onBusinessDays()
  .until("2024-04-19");

const workDays = businessDays.get();
```

#### 3. Monthly Reports
```typescript
// First day of each month
const monthlyReports = DateTime.from("2024-03-01")
  .recur(1, TimeUnit.Months)
  .onFirstOfMonth()
  .times(12); // Next 12 months

const reportDates = monthlyReports.get();
// Or use the shorter syntax:
const reportDates = monthlyReports.get(12);
```

#### 4. Complex Scheduling
```typescript
// Every 2 weeks on Tuesday
const biweeklyMeetings = DateTime.from("2024-03-19")
  .recur(2, TimeUnit.Weeks)
  .onWeekday("tuesday")
  .until("2024-12-31");

const meetingSchedule = biweeklyMeetings.get();
```

#### 5. Custom Filters
```typescript
// Custom filter for specific conditions
const customRecurrence = DateTime.from("2024-03-19")
  .recur(1, TimeUnit.Days)
  .filter(date => {
    // Only include dates that are not holidays
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    return !isWeekend;
  })
  .times(20);
```

### Advanced Recurrence Patterns

#### Multi-Condition Recurrence with Specific Weekday and Time

Schedule events that recur on a specific weekday but also at specific times of day:

```typescript
// Every Monday at 10 AM, but skip if it's a public holiday
const mondayMeetingsAt10 = DateTime.from("2024-03-01 10:00:00")
  .recur(1, TimeUnit.Weeks)
  .onWeekday("monday")
  .filter(date => !date.isHoliday()) // Skip public holidays
  .times(12); // Next 12 meetings

// Every Tuesday and Thursday at 2 PM, business hours only
const afternoonMeetings = DateTime.from("2024-03-01 14:00:00")
  .recur(1, TimeUnit.Days)
  .filter(date => {
    const day = date.getDay();
    const hour = date.getHours();
    const isHoliday = date.isHoliday();
    
    // Tuesday (2) or Thursday (4), during business hours, not a holiday
    return (day === 2 || day === 4) && 
           hour >= 9 && hour < 17 && 
           !isHoliday;
  })
  .times(20);
```

#### Overlapping Recurrences

Create recurrence patterns that are constrained to specific time periods:

```typescript
// Every week, but only during the semester months: January - May
const semesterWeeks = DateTime.from("2024-01-15")
  .recur(1, TimeUnit.Weeks)
  .filter(date => {
    const month = date.getMonth(); // 0-based (0 = January)
    return month >= 0 && month <= 4; // January to May
  })
  .onWeekday("monday")
  .times(16); // 16 weeks in the semester

// Summer camp sessions: June - August, Monday starts
const summerCamp = DateTime.from("2024-06-01")
  .recur(1, TimeUnit.Weeks)
  .filter(date => {
    const month = date.getMonth();
    return month >= 5 && month <= 7; // June (5) to August (7)
  })
  .onWeekday("monday")
  .times(12);
```

#### Chained Filters with Multiple Conditions

Combine multiple filters for complex business logic:

```typescript
// Every Monday at 9 AM, but excluding public holidays and work hours outside of 9-5
const workMondayMeetings = DateTime.from("2024-03-01 09:00:00")
  .recur(1, TimeUnit.Weeks)
  .onWeekday("monday")
  .filter(date => {
    const isHoliday = date.isHoliday();
    const hour = date.getHours();
    return !isHoliday && hour >= 9 && hour < 17;
  })
  .times(10);

// Multi-region holiday exclusion
const globalMeetings = DateTime.from("2024-03-01 14:00:00")
  .recur(1, TimeUnit.Weeks)
  .onWeekday("wednesday")
  .filter(date => {
    const isUSHoliday = date.isHoliday({ region: "US" });
    const isEUHoliday = date.isHoliday({ region: "EU" });
    const hour = date.getHours();
    return !isUSHoliday && !isEUHoliday && hour >= 9 && hour < 17;
  })
  .times(10);
```

#### Academic Calendar with Breaks

Complex scheduling for educational institutions:

```typescript
// Academic year with semester breaks
const academicYear = DateTime.from("2024-09-01")
  .recur(1, TimeUnit.Weeks)
  .filter(date => {
    const month = date.getMonth();
    
    // Fall semester: September - December
    if (month >= 8 && month <= 11) {
      // Exclude Thanksgiving week (4th Thursday in November)
      if (month === 10) { // November
        const thanksgivingWeek = date.weekNumber();
        const fourthThursday = DateTime.from("2024-11-01")
          .recur(1, TimeUnit.Weeks)
          .onNthWeekdayOfMonth(4, "thursday")
          .times(1)
          .get()[0];
        const thanksgivingWeekNum = fourthThursday.weekNumber();
        
        if (date.weekNumber() === thanksgivingWeekNum) {
          return false; // Skip Thanksgiving week
        }
      }
      return true;
    }
    
    // Spring semester: January - May
    if (month >= 0 && month <= 4) {
      // Exclude Spring Break (typically March)
      if (month === 2) { // March
        const weekNum = date.weekNumber();
        // Assume Spring Break is week 10-11 of the year
        if (weekNum >= 10 && weekNum <= 11) {
          return false; // Skip Spring Break
        }
      }
      return true;
    }
    
    return false; // Summer break
  })
  .onWeekday("monday")
  .times(32); // Full academic year
```

### Advanced Patterns

#### Nth Weekday of Month
```typescript
// Third Monday of each month
const thirdMondays = DateTime.from("2024-03-01")
  .recur(1, TimeUnit.Months)
  .onNthWeekdayOfMonth(3, "monday")
  .times(6);
```

#### Last Day of Month
```typescript
// Last day of each month
const monthEnds = DateTime.from("2024-03-01")
  .recur(1, TimeUnit.Months)
  .onLastOfMonth()
  .times(12);
```

#### Streaming Recurrence
```typescript
// Stream dates asynchronously (useful for real-time applications)
const streamingRecurrence = DateTime.from("2024-03-19")
  .recur(1, TimeUnit.Hours)
  .asAsyncIterable(1000); // 1 second delay between yields

// Usage in async function
async function processStreamingDates() {
  for await (const date of streamingRecurrence) {
    console.log(`Processing: ${date.format('YYYY-MM-DD HH:mm:ss')}`);
    // Process each date as it comes
  }
}
```

### Recurrence API Reference

#### Creating Recurrence Patterns

```typescript
// Method 1: Simple parameters
DateTime.recur(interval: number, unit: TimeUnit, maxOccurrences?: number)

// Method 2: Options object
DateTime.recur({
  interval?: number,
  unit?: TimeUnit,
  maxOccurrences?: number,
  endDate?: DateTime | string,
  filters?: RecurrenceFilter[]
})
```

#### Recurrence Methods

- **`every(interval: number, unit: TimeUnit)`**: Set the recurrence interval
- **`times(maxOccurrences: number)`**: Limit the number of occurrences
- **`until(endDate: DateTime | string)`**: Set an end date for the recurrence
- **`filter(filter: RecurrenceFilter)`**: Add a custom filter function
- **`onWeekdays()`**: Filter to only include weekdays (Monday-Friday)
- **`onBusinessDays()`**: Alias for `onWeekdays()`
- **`onWeekday(day: string | number)`**: Filter to a specific weekday
- **`onFirstOfMonth()`**: Filter to only the first day of each month
- **`onLastOfMonth()`**: Filter to only the last day of each month
- **`onNthWeekdayOfMonth(n: number, weekday: string)`**: Filter to the nth occurrence of a weekday in each month
- **`get()`**: Get all matching dates as an array
- **`get(maxOccurrences: number)`**: Get a limited number of matching dates (equivalent to `times(n).get()`)
- **`asAsyncIterable(delayMs?: number, maxOccurrences?: number)`**: Stream dates asynchronously
- **`humanize()`**: Convert the recurrence pattern to a human-readable description
- **`toCron()`**: Convert the recurrence pattern to a CRON expression

#### CRON-Related Methods

- **`DateTime.fromCron(cronExpression: string)`**: Create a recurrence from a CRON expression
- **`CronParser.parse(cronExpression: string, dialect?: CronDialect)`**: Parse a CRON expression into fields

#### TimeUnit Values

```typescript
enum TimeUnit {
  Milliseconds = 'milliseconds',
  Seconds = 'seconds',
  Minutes = 'minutes',
  Hours = 'hours',
  Days = 'days',
  Weeks = 'weeks',
  Months = 'months',
  Years = 'years'
}
```

#### Weekday Names

When using `onWeekday()` or `onNthWeekdayOfMonth()`, you can use:
- String names: `"sunday"`, `"monday"`, `"tuesday"`, `"wednesday"`, `"thursday"`, `"friday"`, `"saturday"`
- Numeric values: `0` (Sunday) through `6` (Saturday)

### Timezone Considerations in Recurrence Patterns

Timezone handling is crucial for recurrence patterns, especially in scheduling applications that span multiple timezones. Understanding how timezones affect recurrence can prevent common scheduling issues.

#### How Timezones Affect Recurrence

Recurrence patterns inherit the timezone context from the starting DateTime object. This means:

1. **The starting date's timezone determines the recurrence context**
2. **All generated dates maintain the same timezone setting**
3. **Timezone conversions can affect the actual occurrence times**

#### Common Timezone Scenarios

##### 1. UTC-Based Recurrence (Recommended for Global Applications)

```typescript
// Create recurrence in UTC - safest for global applications
const utcStart = DateTime.from("2024-03-19T09:00:00Z", true); // UTC
const globalMeetings = utcStart
  .recur(1, TimeUnit.Weeks)
  .times(10);

// Convert to local timezone for display
const localTimes = globalMeetings.get().map(date => 
  date.convertToTimeZone(TimeZone.AmericaNewYork)
);
```

##### 2. Local Timezone Recurrence

```typescript
// Recurrence in local timezone
const localStart = DateTime.from("2024-03-19 09:00:00"); // Local time
const localMeetings = localStart
  .recur(1, TimeUnit.Weeks)
  .times(10);

// This will shift with daylight saving time changes
```

##### 3. Cross-Timezone Scheduling

```typescript
// Schedule meetings that work for multiple timezones
const nyStart = DateTime.from("2024-03-19 09:00:00"); // Local time, convert as needed

const crossTimezoneMeetings = nyStart
  .recur(1, TimeUnit.Weeks)
  .times(10);

// Convert to different timezones for participants
const londonTimes = crossTimezoneMeetings.get().map(date => 
  date.convertToTimeZone(TimeZone.EuropeLondon)
);
const tokyoTimes = crossTimezoneMeetings.get().map(date => 
  date.convertToTimeZone(TimeZone.AsiaTokyo)
);
```

#### Daylight Saving Time (DST) Considerations

DST transitions can cause unexpected behavior in recurrence patterns:

##### Problem: DST Ambiguity

```typescript
// ❌ Problematic: Recurrence during DST transition
const dstStart = DateTime.from("2024-11-03 02:30:00"); // During DST fallback
const problematicRecurrence = dstStart
  .recur(1, TimeUnit.Days)
  .times(7);

// This can cause duplicate or missing times during DST transitions
```

##### Solution: Use UTC or Handle DST Explicitly

```typescript
// ✅ Solution 1: Use UTC to avoid DST issues
const utcStart = DateTime.from("2024-11-03T06:30:00Z", true); // 2:30 AM EST
const safeRecurrence = utcStart
  .recur(1, TimeUnit.Days)
  .times(7);

// ✅ Solution 2: Handle DST transitions explicitly
const dstAwareRecurrence = DateTime.from("2024-11-03 02:30:00")
  .recur(1, TimeUnit.Days)
  .filter(date => {
    // Skip ambiguous times during DST transitions
    const hour = date.getHours();
    return hour !== 2 || !date.isInDST();
  })
  .times(7);
```

#### Best Practices for Timezone-Aware Recurrence

##### 1. Store Recurrence Patterns in UTC

```typescript
// ✅ Best Practice: Store in UTC, convert for display
const createRecurrencePattern = (localTime: string, timezone: string) => {
  // Convert local time to UTC for storage
  const localDateTime = DateTime.inZone(timezone).from(localTime);
  const utcDateTime = localDateTime.convertToTimeZone(TimeZone.UTC);
  
  return utcDateTime.recur(1, TimeUnit.Weeks);
};

// Usage
const pattern = createRecurrencePattern("09:00:00", "America/New_York");
```

##### 2. Handle Business Hours Across Timezones

```typescript
// Create business-hour aware recurrence
const createBusinessHourRecurrence = (startTime: string, timezone: string) => {
  const baseTime = DateTime.inZone(timezone).from(startTime);
  
  return baseTime
    .recur(1, TimeUnit.Days)
    .onBusinessDays()
    .filter(date => {
      const hour = date.getHours();
      // Only include times between 9 AM and 5 PM in the target timezone
      return hour >= 9 && hour < 17;
    });
};
```

##### 3. Validate Timezone Compatibility

```typescript
// Check if a recurrence pattern works for all participants
const validateTimezoneCompatibility = (
  recurrence: Recurrence, 
  timezones: string[]
) => {
  const dates = recurrence.get();
  
  return dates.every(date => {
    return timezones.every(tz => {
      const converted = date.convertToTimeZone(tz as TimeZone);
      const hour = converted.getHours();
      // Check if time falls within business hours (9 AM - 5 PM)
      return hour >= 9 && hour < 17;
    });
  });
};
```

#### Common Pitfalls and Solutions

##### Pitfall 1: Ignoring DST Transitions

```typescript
// ❌ Problem: Meeting time shifts during DST
const meeting = DateTime.from("2024-03-10 02:00:00") // Before DST
  .recur(1, TimeUnit.Days)
  .times(30);

// After DST starts, 2:00 AM becomes 3:00 AM
```

**Solution:**
```typescript
// ✅ Use UTC or handle DST explicitly
const meeting = DateTime.from("2024-03-10T07:00:00Z", true) // 2:00 AM EST in UTC
  .recur(1, TimeUnit.Days)
  .times(30);
```

##### Pitfall 2: Timezone Mismatch in Recurrence Chain

```typescript
// ❌ Problem: Mixing timezone contexts
const start = DateTime.from("2024-03-19T09:00:00Z", true); // UTC
const end = DateTime.from("2024-12-31 17:00:00"); // Local time

const recurrence = start.recur(1, TimeUnit.Weeks).until(end);
// This can cause unexpected behavior due to timezone mismatch
```

**Solution:**
```typescript
// ✅ Ensure consistent timezone context
const start = DateTime.from("2024-03-19T09:00:00Z", true); // UTC
const end = DateTime.from("2024-12-31T17:00:00Z", true); // UTC

const recurrence = start.recur(1, TimeUnit.Weeks).until(end);
```

##### Pitfall 3: Assuming Local Timezone for Global Applications

```typescript
// ❌ Problem: Server timezone affects global scheduling
const globalMeeting = DateTime.now() // Server's local timezone
  .recur(1, TimeUnit.Weeks)
  .times(10);
```

**Solution:**
```typescript
// ✅ Use explicit timezone or UTC
const globalMeeting = DateTime.inZone("UTC").now()
  .recur(1, TimeUnit.Weeks)
  .times(10);
```

#### Timezone-Aware Recurrence Examples

##### Example 1: Global Team Standup

```typescript
// Create a standup that works for teams in NY, London, and Tokyo
const createGlobalStandup = () => {
  // Start with 9 AM New York time
  const nyStart = DateTime.from("2024-03-19 09:00:00"); // Local time
  
  const standupPattern = nyStart
    .recur(1, TimeUnit.Days)
    .onBusinessDays()
    .times(20);
  
  // Convert to different timezones
  const times = {
    newYork: standupPattern.get(),
    london: standupPattern.get().map(d => d.convertToTimeZone(TimeZone.EuropeLondon)),
    tokyo: standupPattern.get().map(d => d.convertToTimeZone(TimeZone.AsiaTokyo))
  };
  
  return times;
};
```

##### Example 2: DST-Safe Recurrence

```typescript
// Create a recurrence pattern that handles DST transitions safely
const createDSTSafeRecurrence = (hour: number, minute: number) => {
  // Use UTC to avoid DST issues
  const utcTime = DateTime.from(`2024-03-19T${hour}:${minute}:00Z`, true);
  
  return utcTime
    .recur(1, TimeUnit.Days)
    .filter(date => {
      // Additional validation if needed
      return true;
    });
};
```

##### Example 3: Multi-Timeframe Recurrence

```typescript
// Create different recurrence patterns for different timezones
const createTimeframeRecurrence = () => {
  const patterns = {
    // Morning meetings for US East Coast
    usEast: DateTime.from("2024-03-19 09:00:00")
      .recur(1, TimeUnit.Weeks)
      .onBusinessDays(),
    
    // Afternoon meetings for Europe
    europe: DateTime.from("2024-03-19 14:00:00")
      .recur(1, TimeUnit.Weeks)
      .onBusinessDays(),
    
    // Evening meetings for Asia
    asia: DateTime.from("2024-03-19 18:00:00")
      .recur(1, TimeUnit.Weeks)
      .onBusinessDays()
  };
  
  return patterns;
};
```

#### Summary of Timezone Best Practices

1. **Use UTC for storage**: Store all recurrence patterns in UTC to avoid timezone-related issues
2. **Convert for display**: Convert to local timezones only when displaying to users
3. **Handle DST explicitly**: Be aware of daylight saving time transitions and handle them appropriately
4. **Validate timezone compatibility**: Ensure recurrence patterns work for all participants
5. **Use explicit timezones**: Avoid relying on server or system timezone settings
6. **Test edge cases**: Test recurrence patterns around DST transitions and timezone boundaries

### Holiday Management

The holiday system allows you to define and manage holidays using natural language descriptions, making it easy to create custom holiday calendars for your organization or region.

#### Getting Started with Built-in Holidays

The library comes with pre-configured holiday calendars for common regions, so you can start using holiday functionality immediately:

```typescript
import { DateTime, HolidayProvider } from 'chrono-ts';

// Use built-in US Federal Holidays
const date = DateTime.from("2024-07-04");
date.isHoliday(); // true - uses default US holidays
date.getHolidayName(); // "Independence Day"

// Use built-in holidays for other regions
date.isHoliday({ region: "US" }); // US Federal Holidays
date.isHoliday({ region: "EU" }); // European Holidays
date.isHoliday({ region: "JP" }); // Japanese Holidays
date.isHoliday({ region: "IN" }); // Indian Holidays
```

#### Custom Holiday Calendars

When you need custom holidays for your organization, you can easily extend or override the defaults:

```typescript
import { HolidayProvider } from 'chrono-ts';

// US Federal Holidays (built-in) + Company-specific holidays
const companyHolidays = new HolidayProvider([
  // Extend with company-specific patterns
  { name: "Summer Friday", pattern: "every Friday in July and August" },
  { name: "Company Retreat", pattern: "second Friday in October" },
  { name: "Year End Shutdown", pattern: "December 24 through December 31" },
  { name: "Team Building Day", pattern: "first Friday in March" }
]);

// Use both built-in and custom holidays
const date = DateTime.from("2024-07-05"); // Day after Independence Day
date.isHoliday(); // false (not a US Federal holiday)
date.isHoliday(companyHolidays); // true (Summer Friday)
```

#### Built-in Holiday Regions

The library includes comprehensive holiday calendars for:

- **US**: Federal holidays (New Year's Day, MLK Day, Presidents' Day, Memorial Day, Independence Day, Labor Day, Columbus Day, Veterans Day, Thanksgiving, Christmas)
- **EU**: European holidays (New Year's Day, May Day, Christmas, Boxing Day, etc.)
- **JP**: Japanese holidays (New Year's Day, Coming of Age Day, Golden Week, Obon, etc.)
- **IN**: Indian holidays (Republic Day, Independence Day, Gandhi Jayanti, etc.)
- **UK**: UK Bank holidays
- **CA**: Canadian holidays
- **AU**: Australian holidays

#### Natural Language Holiday Patterns

Define custom holidays using intuitive, readable patterns:

```typescript
// US Federal Holidays (already included by default)
const usHolidays = new HolidayProvider([
  { name: "New Year's Day", pattern: "January 1" },
  { name: "Martin Luther King Jr. Day", pattern: "third Monday in January" },
  { name: "Presidents' Day", pattern: "third Monday in February" },
  { name: "Memorial Day", pattern: "last Monday in May" },
  { name: "Independence Day", pattern: "July 4" },
  { name: "Labor Day", pattern: "first Monday in September" },
  { name: "Columbus Day", pattern: "second Monday in October" },
  { name: "Veterans Day", pattern: "November 11" },
  { name: "Thanksgiving", pattern: "fourth Thursday in November" },
  { name: "Christmas Day", pattern: "December 25" }
]);

// Company-Specific Holidays (custom additions)
const companyHolidays = new HolidayProvider([
  { name: "Summer Friday", pattern: "every Friday in July and August" },
  { name: "Company Retreat", pattern: "second Friday in October" },
  { name: "Year End Shutdown", pattern: "December 24 through December 31" },
  { name: "Team Building Day", pattern: "first Friday in March" }
]);
```

#### Simple Usage Examples

```typescript
// Check if today is a holiday (uses default US holidays)
const today = DateTime.now();
if (today.isHoliday()) {
  console.log(`Today is ${today.getHolidayName()}!`);
}

// Business days excluding holidays (uses default US holidays)
const workDays = DateTime.from("2024-01-01")
  .recur(1, TimeUnit.Days)
  .onBusinessDays()
  .filter(date => !date.isHoliday()) // Uses default US holidays
  .times(20);

// Check holidays in different regions
const date = DateTime.from("2024-12-25");
date.isHoliday({ region: "US" }); // true - Christmas
date.isHoliday({ region: "JP" }); // false - not a Japanese holiday
date.isHoliday({ region: "EU" }); // true - Christmas in Europe
```

#### Advanced Customization

When you need more control, you can create fully custom holiday calendars:

```typescript
// Regional and Cultural Holidays
const euHolidays = new HolidayProvider([
  { name: "New Year's Day", pattern: "January 1" },
  { name: "May Day", pattern: "May 1" },
  { name: "Christmas Day", pattern: "December 25" },
  { name: "Boxing Day", pattern: "December 26" }
]);

// Japanese Holidays
const japanHolidays = new HolidayProvider([
  { name: "New Year's Day", pattern: "January 1" },
  { name: "Coming of Age Day", pattern: "second Monday in January" },
  { name: "National Foundation Day", pattern: "February 11" },
  { name: "Golden Week", pattern: "April 29 through May 5" }
]);

// Indian Holidays
const indiaHolidays = new HolidayProvider([
  { name: "Republic Day", pattern: "January 26" },
  { name: "Independence Day", pattern: "August 15" },
  { name: "Gandhi Jayanti", pattern: "October 2" }
]);
```

#### Integration with DateTime

```typescript
// Check if a date is a holiday (uses default US holidays)
const date = DateTime.from("2024-07-04");
date.isHoliday(); // true
date.getHolidayName(); // "Independence Day"

// Check with specific region
date.isHoliday({ region: "US" }); // true
date.isHoliday({ region: "EU" }); // false

// Check with custom holiday provider
date.isHoliday(companyHolidays); // false (not a company holiday)

// Get holiday information
const thanksgiving = DateTime.from("2024-11-28");
if (thanksgiving.isHoliday()) {
  console.log(`Today is ${thanksgiving.getHolidayName()}!`);
  // Output: "Today is Thanksgiving!"
}

// Check multiple holiday providers
const isAnyHoliday = date.isHoliday() || date.isHoliday(companyHolidays);
```

#### Integration with Recurrence Patterns

```typescript
// Business days excluding default holidays
const workDays = DateTime.from("2024-01-01")
  .recur(1, TimeUnit.Days)
  .onBusinessDays()
  .filter(date => !date.isHoliday()) // Uses default US holidays
  .times(20);

// Business days excluding custom holidays
const customWorkDays = DateTime.from("2024-01-01")
  .recur(1, TimeUnit.Days)
  .onBusinessDays()
  .filter(date => !date.isHoliday(companyHolidays))
  .times(20);

// Only holiday recurrence (default US holidays)
const holidaySchedule = DateTime.from("2024-01-01")
  .recur(1, TimeUnit.Days)
  .filter(date => date.isHoliday()) // Uses default US holidays
  .until("2024-12-31");

// Custom business logic with holidays
const deliveryDays = DateTime.from("2024-01-01")
  .recur(1, TimeUnit.Days)
  .filter(date => {
    // Exclude weekends and default holidays
    return !date.isWeekend() && !date.isHoliday();
  })
  .times(50);
```

#### Advanced Holiday Patterns

##### Observance Rules
```typescript
// Holidays that are observed on the next business day if they fall on weekends
const observedHolidays = new HolidayProvider([
  { 
    name: "Christmas", 
    pattern: "December 25", 
    observe: "next Monday if falls on weekend" 
  },
  { 
    name: "New Year's Day", 
    pattern: "January 1", 
    observe: "next Monday if falls on weekend" 
  }
]);
```

##### Conditional Holidays
```typescript
// Elections and other conditional events
const conditionalHolidays = new HolidayProvider([
  { 
    name: "Election Day", 
    pattern: "first Tuesday in November", 
    condition: "every 2 years" 
  },
  { 
    name: "Census Day", 
    pattern: "April 1", 
    condition: "every 10 years" 
  }
]);
```

##### Custom Business Rules
```typescript
// Company-specific patterns
const customHolidays = new HolidayProvider([
  // Summer hours (half days on Fridays)
  { name: "Summer Friday", pattern: "every Friday in July and August" },
  
  // Quarterly all-hands meetings
  { name: "Q1 All-Hands", pattern: "first Friday in April" },
  { name: "Q2 All-Hands", pattern: "first Friday in July" },
  { name: "Q3 All-Hands", pattern: "first Friday in October" },
  { name: "Q4 All-Hands", pattern: "first Friday in January" },
  
  // Holiday shutdown
  { name: "Year End Shutdown", pattern: "December 24 through December 31" }
]);
```

#### Holiday Provider API

```typescript
interface HolidayProvider {
  // Check if a date is a holiday
  isHoliday(date: DateTime): boolean;
  
  // Get the name of the holiday on a specific date
  getHolidayName(date: DateTime): string | null;
  
  // Get all holidays in a date range
  getHolidaysInRange(start: DateTime, end: DateTime): Holiday[];
  
  // Get the next holiday from a given date
  getNextHoliday(from: DateTime): Holiday | null;
  
  // Get the previous holiday from a given date
  getPreviousHoliday(from: DateTime): Holiday | null;
}

interface Holiday {
  name: string;
  date: DateTime;
  pattern: string;
}
```

#### Practical Examples

##### 1. Business Day Calculations
```typescript
// Calculate business days between two dates, excluding default holidays
const calculateBusinessDays = (start: DateTime, end: DateTime) => {
  let businessDays = 0;
  let current = start;
  
  while (current.isBefore(end)) {
    if (!current.isWeekend() && !current.isHoliday()) { // Uses default US holidays
      businessDays++;
    }
    current = current.add(1, TimeUnit.Days);
  }
  
  return businessDays;
};

// Usage
const startDate = DateTime.from("2024-01-01");
const endDate = DateTime.from("2024-01-31");
const businessDays = calculateBusinessDays(startDate, endDate);
console.log(`Business days: ${businessDays}`);
```

##### 2. Holiday-Aware Scheduling
```typescript
// Schedule meetings only on business days (excluding default holidays)
const scheduleMeetings = (startDate: DateTime, count: number) => {
  return startDate
    .recur(1, TimeUnit.Days)
    .filter(date => {
      return !date.isWeekend() && !date.isHoliday(); // Uses default US holidays
    })
    .times(count);
};

// Usage
const meetings = scheduleMeetings(DateTime.from("2024-01-01"), 10);
```

##### 3. Multi-Region Holiday Management
```typescript
// Handle holidays for a global team using built-in regions
const isGlobalHoliday = (date: DateTime, regions: string[]) => {
  return regions.some(region => 
    date.isHoliday({ region })
  );
};

// Usage
const date = DateTime.from("2024-12-25");
const isHoliday = isGlobalHoliday(date, ["US", "EU", "UK"]);
// true - Christmas is a holiday in US, EU, and UK
```

##### 4. Holiday Calendar Generation
```typescript
// Generate a holiday calendar for the year (using default US holidays)
const generateHolidayCalendar = (year: number) => {
  const start = DateTime.from(`${year}-01-01`);
  const end = DateTime.from(`${year}-12-31`);
  
  // Get all US Federal holidays for the year
  return HolidayProvider.getDefault().getHolidaysInRange(start, end);
};

// Usage
const calendar2024 = generateHolidayCalendar(2024);
calendar2024.forEach(holiday => {
  console.log(`${holiday.date.format('YYYY-MM-DD')}: ${holiday.name}`);
});
```

#### Best Practices for Holiday Management

1. **Start with defaults**: Use built-in holiday calendars for common regions
2. **Extend when needed**: Add custom holidays only when necessary
3. **Use descriptive names**: Make holiday names clear and meaningful
4. **Group related holidays**: Use regions or categories to organize holidays
5. **Handle observance rules**: Consider how holidays are observed when they fall on weekends
6. **Test edge cases**: Verify holiday calculations around year boundaries and leap years
7. **Document custom patterns**: Explain any company-specific or regional holiday rules
8. **Consider timezones**: Ensure holiday calculations work correctly across timezones

## CRON Expression Support

chrono-ts provides comprehensive CRON expression support for creating and working with recurrence patterns. You can parse CRON expressions, convert them to human-readable descriptions, and convert recurrence patterns back to CRON expressions.

### CRON Dialect Support

The library supports multiple CRON dialects to accommodate different systems:

- **5-field standard**: `"0 9 * * *"` (minute, hour, day, month, weekday)
- **6-field with seconds**: `"0 0 9 * * *"` (second, minute, hour, day, month, weekday)
- **7-field Quartz**: `"0 0 9 * * * 2024"` (second, minute, hour, day, month, weekday, year)

```typescript
import { CronParser, DateTime } from 'chrono-ts';

// Parse different CRON formats
const standard = CronParser.parse("0 9 * * *");        // 9:00 AM daily
const withSeconds = CronParser.parse("30 0 9 * * *");   // 9:00:30 AM daily
const quartz = CronParser.parse("0 0 9 * * 1-5 2024"); // 9:00 AM weekdays in 2024

// All formats are automatically detected
console.log(standard.minute.values); // [0]
console.log(standard.hour.values);   // [9]
```

### Creating Recurrence from CRON

```typescript
// Parse CRON expression and create recurrence
const dailyAt9AM = DateTime.from("2024-03-19")
  .fromCron("0 9 * * *");

// Get next 7 occurrences
const nextWeek = dailyAt9AM.get(7);
console.log(nextWeek.map(date => date.format('YYYY-MM-DD HH:mm')));
// ["2024-03-19 09:00", "2024-03-20 09:00", "2024-03-21 09:00", ...]

// Complex CRON patterns
const businessHours = DateTime.from("2024-03-19")
  .fromCron("0 9-17 * * 1-5"); // Every hour from 9-17 on weekdays

const quarterlyReports = DateTime.from("2024-03-19")
  .fromCron("0 9 1 1,4,7,10 *"); // 9 AM on Jan 1, Apr 1, Jul 1, Oct 1
```

### Humanizing CRON Expressions

Convert CRON expressions to human-readable descriptions:

```typescript
// Basic humanization
const recurrence = DateTime.from("2024-03-19").fromCron("0 9 * * *");
console.log(recurrence.humanize()); // "Every day at 9:00 AM"

// More complex examples
const weekdayMorning = DateTime.from("2024-03-19").fromCron("0 9 * * 1-5");
console.log(weekdayMorning.humanize()); // "Every day at 9:00 AM"

const biweekly = DateTime.from("2024-03-19").recur(2, TimeUnit.Weeks);
console.log(biweekly.humanize()); // "Every 2 weeks at 12:00 PM"

// With time formatting
const hourly = DateTime.from("2024-03-19 14:30").recur(1, TimeUnit.Hours);
console.log(hourly.humanize()); // "Every hour at 2:30 PM"
```

### Converting Recurrence to CRON

Convert recurrence patterns back to CRON expressions:

```typescript
// Daily recurrence
const daily = DateTime.from("2024-03-19 09:30").recur(1, TimeUnit.Days);
console.log(daily.toCron()); // "30 9 * * *"

// Weekly recurrence
const weekly = DateTime.from("2024-03-19 10:00").recur(1, TimeUnit.Weeks);
console.log(weekly.toCron()); // "0 10 * * 2" (Tuesday)

// Every 15 minutes
const every15Min = DateTime.from("2024-03-19").recur(15, TimeUnit.Minutes);
console.log(every15Min.toCron()); // "*/15 * * * *"

// With seconds (6-field format)
const every30Sec = DateTime.from("2024-03-19").recur(30, TimeUnit.Seconds);
console.log(every30Sec.toCron()); // "*/30 * * * * *"
```

### Advanced CRON Patterns

#### Range Patterns
```typescript
// Business hours (9 AM to 5 PM)
const businessHours = DateTime.from("2024-03-19")
  .fromCron("0 9-17 * * 1-5");

// Weekend mornings (8-10 AM on Saturday and Sunday)
const weekendMornings = DateTime.from("2024-03-19")
  .fromCron("0 8-10 * * 0,6");
```

#### Step Patterns
```typescript
// Every 15 minutes during business hours
const quarterHourly = DateTime.from("2024-03-19")
  .fromCron("*/15 9-17 * * 1-5");

// Every 2 hours from 9 AM to 5 PM
const everyTwoHours = DateTime.from("2024-03-19")
  .fromCron("0 9-17/2 * * *");
```

#### List Patterns
```typescript
// Specific times: 9:00, 12:00, 15:00, 18:00
const specificTimes = DateTime.from("2024-03-19")
  .fromCron("0 9,12,15,18 * * *");

// First and 15th of each month
const bimonthly = DateTime.from("2024-03-19")
  .fromCron("0 9 1,15 * *");
```

### Common CRON Use Cases

#### 1. Backup Schedules
```typescript
// Daily backup at 2 AM
const dailyBackup = DateTime.from("2024-03-19")
  .fromCron("0 2 * * *");

// Weekly backup on Sunday at 1 AM
const weeklyBackup = DateTime.from("2024-03-19")
  .fromCron("0 1 * * 0");

console.log(dailyBackup.humanize()); // "Every day at 2:00 AM"
console.log(weeklyBackup.humanize()); // "Every week at 1:00 AM"
```

#### 2. Business Reports
```typescript
// Monthly reports on the 1st at 9 AM
const monthlyReports = DateTime.from("2024-03-19")
  .fromCron("0 9 1 * *");

// Quarterly reports at 9 AM on the 1st of Q1,Q2,Q3,Q4
const quarterlyReports = DateTime.from("2024-03-19")
  .fromCron("0 9 1 1,4,7,10 *");

console.log(monthlyReports.humanize()); // "Every month at 9:00 AM"
console.log(quarterlyReports.humanize()); // "Every day at 9:00 AM"
```

#### 3. Monitoring and Health Checks
```typescript
// Every 5 minutes during business hours
const healthChecks = DateTime.from("2024-03-19")
  .fromCron("*/5 9-17 * * 1-5");

// Every 30 seconds (using 6-field format)
const realTimeMonitoring = DateTime.from("2024-03-19")
  .fromCron("*/30 * * * * *");
```

### Bidirectional Conversion

Convert between CRON expressions and recurrence patterns seamlessly:

```typescript
// CRON → Recurrence → Human → CRON
const originalCron = "0 9-17 * * 1-5";
const recurrence = DateTime.from("2024-03-19").fromCron(originalCron);
const humanized = recurrence.humanize();
const backToCron = recurrence.toCron();

console.log(`Original: ${originalCron}`);
console.log(`Human: ${humanized}`);
console.log(`Back to CRON: ${backToCron}`);
```

### Error Handling

```typescript
// Invalid CRON expressions throw descriptive errors
try {
  CronParser.parse("invalid cron");
} catch (error) {
  console.error(error.message); // "Invalid duration format: invalid cron"
}

// Validation for field counts
try {
  CronParser.parse("0 9 * *"); // Too few fields
} catch (error) {
  console.error(error.message); // "Invalid CRON format: expected 5, 6, or 7 fields"
}

// Validation for field values
try {
  CronParser.parse("0 25 * * *"); // Invalid hour
} catch (error) {
  console.error(error.message); // "Invalid hour value: 25"
}
```

### CRON Expression Reference

#### Field Order and Values

| Field | 5-field | 6-field | 7-field | Values | Special Characters |
|-------|---------|---------|---------|--------|--------------------|
| Second | - | 0 | 0 | 0-59 | *, /, -, , |
| Minute | 0 | 1 | 1 | 0-59 | *, /, -, , |
| Hour | 1 | 2 | 2 | 0-23 | *, /, -, , |
| Day | 2 | 3 | 3 | 1-31 | *, /, -, , |
| Month | 3 | 4 | 4 | 1-12 | *, /, -, , |
| Weekday | 4 | 5 | 5 | 0-7 (0,7=Sun) | *, /, -, , |
| Year | - | - | 6 | 1970-3000 | *, /, -, , |

#### Special Characters

- `*` (asterisk): Matches all values
- `/` (slash): Step values (e.g., `*/15` = every 15 units)
- `-` (dash): Ranges (e.g., `9-17` = 9 through 17)
- `,` (comma): Lists (e.g., `1,3,5` = 1st, 3rd, and 5th)

## Duration Management

The Duration class provides first-class duration objects that can be used for time calculations, similar to Moment.js. You can create durations, perform arithmetic with them, and use them directly with DateTime objects.

### Basic Duration Usage

```typescript
import { Duration, TimeUnit } from 'chrono-ts';

// Create Duration objects
const twoHours = Duration.from(2, TimeUnit.Hours);
const threeDays = Duration.from(3, TimeUnit.Days);
const thirtyMinutes = Duration.from(30, TimeUnit.Minutes);

// Use Duration with DateTime (like Moment.js)
const date = DateTime.from("2024-03-19T12:00:00");
const newDate = date.add(twoHours); // Adds 2 hours
const earlierDate = date.subtract(threeDays); // Subtracts 3 days

// Parse Duration from string - multiple formats supported
const parsedDuration = Duration.parse("2h 30m"); // 2 hours 30 minutes
const complexDuration = Duration.parse("1d 3h 15m"); // 1 day 3 hours 15 minutes

// ISO 8601 format support
const iso8601 = Duration.parse("P1DT3H30M"); // 1 day 3 hours 30 minutes
const isoWithSeconds = Duration.parse("PT1H30M45S"); // 1 hour 30 minutes 45 seconds

// Full word units
const fullWords = Duration.parse("2 hours 30 minutes");
const mixedFormats = Duration.parse("1 day 3h 30 minutes");

// Negative durations
const negative = Duration.parse("-2h 30m"); // Negative 2 hours 30 minutes
```

### Duration Arithmetic

```typescript
// Add durations together
const workDay = Duration.from(8, TimeUnit.Hours);
const lunchBreak = Duration.from(1, TimeUnit.Hours);
const actualWorkTime = workDay.subtract(lunchBreak); // 7 hours

// Complex calculations
const projectDuration = Duration.from(2, TimeUnit.Weeks);
const weekendBreak = Duration.from(2, TimeUnit.Days);
const workDaysOnly = projectDuration.subtract(weekendBreak);

// Duration arithmetic
const duration1 = Duration.from(1, TimeUnit.Hours);
const duration2 = Duration.from(30, TimeUnit.Minutes);
const total = duration1.add(duration2); // 1 hour 30 minutes
```

### Duration Arithmetic Configuration

chrono-ts provides configurable duration arithmetic strategies to handle the complex relationship between calendar units (years, months) and fixed units (days, hours, minutes).

```typescript
import { DateTimeConfig } from 'chrono-ts';

// Configure duration behavior globally
DateTimeConfig.configure({
  durationMode: 'strict',           // or 'loose'
  arithmeticStrategy: 'field-wise'  // or 'approximate' or 'millisecond'
});
```

#### Arithmetic Strategies

##### 1. Field-wise Strategy (Default)
```typescript
DateTimeConfig.configure({ arithmeticStrategy: 'field-wise' });

// Calendar units are preserved and combined field by field
const year = Duration.from(1, TimeUnit.Years);     // 1 year, 0 months
const month = Duration.from(6, TimeUnit.Months);   // 0 years, 6 months
const result = year.add(month);                    // 1 year, 6 months

// ✅ Advantages: Preserves calendar precision
// ⚠️  Limitation: Mixed calendar/fixed units can be surprising
const yearFixed = Duration.from(1, TimeUnit.Years);  // Calendar unit
const daysFixed = Duration.from(365, TimeUnit.Days); // Fixed unit
const mixed = yearFixed.subtract(daysFixed);         // Complex conversion logic
```

##### 2. Approximate Strategy
```typescript
DateTimeConfig.configure({ arithmeticStrategy: 'approximate' });

// All units converted to milliseconds using standard approximations
const year = Duration.from(1, TimeUnit.Years);       // ≈ 365.2425 days
const days = Duration.from(365, TimeUnit.Days);      // Exactly 365 days
const result = year.subtract(days);                  // ≈ 0.2425 days difference

// ✅ Advantages: Predictable, works with any unit combination
// ⚠️  Limitation: Calendar units lose precision (1 month ≠ exactly 30 days)
```

##### 3. Millisecond Strategy
```typescript
DateTimeConfig.configure({ arithmeticStrategy: 'millisecond' });

// Force everything to milliseconds (calendar units become approximate)
const year = Duration.from(1, TimeUnit.Years);
const days = Duration.from(365, TimeUnit.Days);
const result = year.subtract(days);                  // Pure millisecond arithmetic

// ✅ Advantages: Fastest, most predictable
// ⚠️  Limitation: Loses all calendar unit semantics
```

#### Duration Modes

##### Strict Mode
```typescript
DateTimeConfig.configure({ durationMode: 'strict' });

Duration.parse("2h 30m");      // ✅ Works - well-formed
Duration.parse("P1DT3H");      // ✅ Works - ISO 8601
Duration.parse("2hours");      // ❌ null - missing space
Duration.parse("1h30m");       // ❌ null - no space between units
```

##### Loose Mode (Default)
```typescript
DateTimeConfig.configure({ durationMode: 'loose' });

Duration.parse("2h 30m");      // ✅ Works
Duration.parse("2 hours");     // ✅ Works - full words
Duration.parse("1h30m");       // ✅ Works - no spaces
Duration.parse("2hrs");        // ✅ Works - common abbreviations
```

### Current Arithmetic Behavior and Limitations

**Understanding the Current Implementation:**

The current Duration arithmetic uses a hybrid approach that tries to be "smart" but can lead to surprising results:

#### ✅ What Works Well

```typescript
// Fixed units only - predictable behavior
const twoHours = Duration.from(2, TimeUnit.Hours);
const thirtyMinutes = Duration.from(30, TimeUnit.Minutes);
const total = twoHours.add(thirtyMinutes); // 2.5 hours

// Calendar units only - field-wise arithmetic
const oneYear = Duration.from(1, TimeUnit.Years);
const sixMonths = Duration.from(6, TimeUnit.Months);
const combined = oneYear.add(sixMonths); // 1 year, 6 months
```

#### ⚠️ Surprising Behaviors

```typescript
// Mixed calendar/fixed units - conversion happens automatically
const oneYear = Duration.from(1, TimeUnit.Years);    // Calendar unit
const threeDays = Duration.from(3, TimeUnit.Days);   // Fixed unit
const result = oneYear.add(threeDays);
// Result: 1 year + 3.00821918 days (365.2425 + 3 days converted to years)

// Equality can be unintuitive
const year = Duration.from(1, TimeUnit.Years);
const days = Duration.from(365, TimeUnit.Days);
console.log(year.as(TimeUnit.Days));     // 365.2425 (not 365!)
// year !== days even though they seem equivalent

// Subtraction order matters for mixed units
const a = year.subtract(days);  // Different from
const b = days.subtract(year);  // this result
```

#### 🚨 Edge Cases to Be Aware Of

```typescript
// Calendar unit approximations
const month = Duration.from(1, TimeUnit.Months);
console.log(month.as(TimeUnit.Days)); // 30.436875 days (average month)
// But real months vary from 28-31 days!

// Leap year considerations
const year2024 = Duration.from(1, TimeUnit.Years); // Always 365.2425 days
// But 2024 is a leap year (366 days), creating calendar arithmetic issues

// Precision loss in conversions
const complex = Duration.parse("1 year 2 months 3 days");
const asMs = complex.as(TimeUnit.Milliseconds);
const backToDuration = Duration.fromMillisecondsWithCalendarUnits(asMs);
// May not exactly equal original due to approximation errors
```

#### 📋 Recommended Patterns

```typescript
// ✅ Use consistent unit types when possible
const allHours = Duration.from(8, TimeUnit.Hours)
  .add(Duration.from(2, TimeUnit.Hours))
  .subtract(Duration.from(30, TimeUnit.Minutes));

// ✅ Be explicit about calendar vs fixed semantics
const payPeriod = Duration.from(2, TimeUnit.Weeks);  // Always 14 days
const monthlyReport = Duration.from(1, TimeUnit.Months); // Variable days

// ✅ Configure arithmetic strategy for your use case
DateTimeConfig.configure({
  arithmeticStrategy: 'millisecond' // For scientific calculations
});

DateTimeConfig.configure({
  arithmeticStrategy: 'field-wise'  // For business logic with calendar units
});
```

### Duration Formatting and Conversion

```typescript
// Format duration as human-readable string
const duration = Duration.from(2, TimeUnit.Hours);
console.log(duration.format()); // "2 hours"

const complexDuration = Duration.from(1, TimeUnit.Days);
console.log(complexDuration.format()); // "1 day"

// Convert to different units
const oneDay = Duration.from(1, TimeUnit.Days);
console.log(oneDay.as(TimeUnit.Hours)); // 24
console.log(oneDay.as(TimeUnit.Minutes)); // 1440
console.log(oneDay.as(TimeUnit.Seconds)); // 86400

// Get specific components
const duration = Duration.from(2, TimeUnit.Hours);
console.log(duration.getHours()); // 2
console.log(duration.getMinutes()); // 0
console.log(duration.getSeconds()); // 0
```

### Practical Examples

#### Work Schedule Calculations

```typescript
// Calculate work schedule with breaks
const startTime = DateTime.from("2024-03-19T09:00:00");
const workDay = Duration.from(8, TimeUnit.Hours);
const lunchBreak = Duration.from(1, TimeUnit.Hours);
const coffeeBreak = Duration.from(15, TimeUnit.Minutes);

const endTime = startTime
  .add(workDay)
  .add(coffeeBreak)
  .add(lunchBreak);

console.log(endTime.format('HH:mm')); // "18:15"
```

#### Project Timeline Management

```