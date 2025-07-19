import { DateTime, Duration, TimeUnits } from './src/index';

console.log('🔍 Testing Drift-Free Arithmetic Principle\n');

// Test 1: Adding 1 month twelve times should equal 1 year
console.log('1. Adding 1 month twelve times vs adding 1 year:');
const startDate = DateTime.from('2024-01-31')!;
console.log(`Starting date: ${startDate.format('YYYY-MM-DD')}`);

// Add 1 month twelve times
let dateByMonths = startDate;
for (let i = 0; i < 12; i++) {
  dateByMonths = dateByMonths.add(1, TimeUnits.Months);
}
console.log(`Adding 1 month × 12: ${dateByMonths.format('YYYY-MM-DD')}`);

// Add 1 year directly
const dateByYear = startDate.add(1, TimeUnits.Years);
console.log(`Adding 1 year directly: ${dateByYear.format('YYYY-MM-DD')}`);
console.log(`Are they equal? ${dateByMonths.format('YYYY-MM-DD') === dateByYear.format('YYYY-MM-DD')}\n`);

// Test 2: Duration arithmetic with calendar units
console.log('2. Duration arithmetic preserving calendar units:');
const oneMonth = Duration.from(1, TimeUnits.Months);
console.log(`1 month duration: ${oneMonth.format()}`);
console.log(`1 month in days (should NOT be flattened): ${oneMonth.as(TimeUnits.Days)}`);

// Add twelve 1-month durations
let twelveMonthsDuration = oneMonth;
for (let i = 0; i < 11; i++) {
  twelveMonthsDuration = twelveMonthsDuration.add(oneMonth);
}
console.log(`Twelve 1-month durations: ${twelveMonthsDuration.format()}`);
console.log(`Months: ${twelveMonthsDuration.getMonths()}, Years: ${twelveMonthsDuration.getYears()}`);

const oneYear = Duration.from(1, TimeUnits.Years);
console.log(`1 year duration: ${oneYear.format()}`);
console.log(`Are twelve months equal to one year? ${twelveMonthsDuration.getYears() === 1 && twelveMonthsDuration.getMonths() === 0}\n`);

// Test 3: Edge case with month-end dates
console.log('3. Month-end date preservation:');
const jan31 = DateTime.from('2024-01-31')!;
console.log(`January 31st: ${jan31.format('YYYY-MM-DD')}`);

const feb = jan31.add(1, TimeUnits.Months);
console.log(`+ 1 month: ${feb.format('YYYY-MM-DD')} (Feb has no 31st, so should be Feb 29 in 2024)`);

const mar = feb.add(1, TimeUnits.Months);
console.log(`+ 1 more month: ${mar.format('YYYY-MM-DD')} (Should preserve the day we landed on)`);

// Test 4: Calendar units vs millisecond approximations
console.log('\n4. Calendar units vs millisecond flattening:');
const calendarYear = Duration.from(1, TimeUnits.Years);
const approximateYear = Duration.from(365.2425 * 24 * 60 * 60 * 1000, TimeUnits.Milliseconds);

console.log(`Calendar year: ${calendarYear.format()}`);
console.log(`Approximate year in ms: ${approximateYear.format()}`);
console.log(`Calendar year preserved? ${calendarYear.getYears() === 1}`);
console.log(`Calendar year has calendar units? ${calendarYear.getYears() > 0 || calendarYear.getMonths() > 0}`);

// Test 5: Different arithmetic strategies
console.log('\n5. Arithmetic strategy impact:');
import { DateTimeConfig } from './src/config';

const year = Duration.from(1, TimeUnits.Years);
const month = Duration.from(1, TimeUnits.Months);

DateTimeConfig.configure({ arithmeticStrategy: 'field-wise' });
const fieldWiseResult = year.add(month);
console.log(`Field-wise: 1 year + 1 month = ${fieldWiseResult.format()}`);
console.log(`  Years: ${fieldWiseResult.getYears()}, Months: ${fieldWiseResult.getMonths()}`);

DateTimeConfig.configure({ arithmeticStrategy: 'approximate' });
const approxResult = year.add(month);
console.log(`Approximate: 1 year + 1 month = ${approxResult.format()}`);
console.log(`  Years: ${approxResult.getYears()}, Months: ${approxResult.getMonths()}`);

DateTimeConfig.configure({ arithmeticStrategy: 'millisecond' });
const msResult = year.add(month);
console.log(`Millisecond: 1 year + 1 month = ${msResult.format()}`);
console.log(`  Years: ${msResult.getYears()}, Months: ${msResult.getMonths()}`);

// Reset to default
DateTimeConfig.instance.reset(); 