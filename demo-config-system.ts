import { Duration, TimeUnits, DateTimeConfig } from './src/index';

console.log('=== Duration Configuration System Demo ===\n');

// Sample durations for testing
const oneYear = Duration.from(1, TimeUnits.Years);
const sixMonths = Duration.from(6, TimeUnits.Months);
const threeDays = Duration.from(3, TimeUnits.Days);
const twoHours = Duration.from(2, TimeUnits.Hours);

console.log('🔧 Testing Different Arithmetic Strategies\n');

// Test Field-wise Strategy (Default)
console.log('1. Field-wise Strategy (Default):');
DateTimeConfig.configure({ arithmeticStrategy: 'field-wise' });

const fieldWiseCalendar = oneYear.add(sixMonths);
console.log(`  1 year + 6 months = ${fieldWiseCalendar.format()}`);

const fieldWiseMixed = oneYear.subtract(threeDays);
console.log(`  1 year - 3 days = ${fieldWiseMixed.format()}`);

const fieldWiseFixed = twoHours.add(Duration.from(30, TimeUnits.Minutes));
console.log(`  2 hours + 30 minutes = ${fieldWiseFixed.format()}`);

// Test Approximate Strategy
console.log('\n2. Approximate Strategy:');
DateTimeConfig.configure({ arithmeticStrategy: 'approximate' });

const approxCalendar = oneYear.add(sixMonths);
console.log(`  1 year + 6 months = ${approxCalendar.format()}`);

const approxMixed = oneYear.subtract(threeDays);
console.log(`  1 year - 3 days = ${approxMixed.format()}`);

const approxFixed = twoHours.add(Duration.from(30, TimeUnits.Minutes));
console.log(`  2 hours + 30 minutes = ${approxFixed.format()}`);

// Test Millisecond Strategy
console.log('\n3. Millisecond Strategy:');
DateTimeConfig.configure({ arithmeticStrategy: 'millisecond' });

const msCalendar = oneYear.add(sixMonths);
console.log(`  1 year + 6 months = ${msCalendar.format()}`);

const msMixed = oneYear.subtract(threeDays);
console.log(`  1 year - 3 days = ${msMixed.format()}`);

const msFixed = twoHours.add(Duration.from(30, TimeUnits.Minutes));
console.log(`  2 hours + 30 minutes = ${msFixed.format()}`);

console.log('\n🎛️ Testing Duration Modes\n');

// Test Strict Mode
console.log('1. Strict Mode:');
DateTimeConfig.configure({ durationMode: 'strict' });

console.log(`  Duration.parse("2h 30m") = ${Duration.parse("2h 30m")?.format() || 'null'}`);
console.log(`  Duration.parse("P1DT3H") = ${Duration.parse("P1DT3H")?.format() || 'null'}`);
console.log(`  Duration.parse("2hours") = ${Duration.parse("2hours")?.format() || 'null'}`);
console.log(`  Duration.parse("1h30m") = ${Duration.parse("1h30m")?.format() || 'null'}`);

// Test Loose Mode
console.log('\n2. Loose Mode:');
DateTimeConfig.configure({ durationMode: 'loose' });

console.log(`  Duration.parse("2h 30m") = ${Duration.parse("2h 30m")?.format() || 'null'}`);
console.log(`  Duration.parse("2 hours") = ${Duration.parse("2 hours")?.format() || 'null'}`);
console.log(`  Duration.parse("1h30m") = ${Duration.parse("1h30m")?.format() || 'null'}`);
console.log(`  Duration.parse("2hrs") = ${Duration.parse("2hrs")?.format() || 'null'}`);

console.log('\n📊 Demonstrating Arithmetic Differences\n');

// Reset to default
DateTimeConfig.configure({ arithmeticStrategy: 'field-wise' });

const testYear = Duration.from(1, TimeUnits.Years);
const testDays = Duration.from(365, TimeUnits.Days);

console.log('Calendar vs Fixed Unit Behavior:');
console.log(`1 year in days: ${testYear.as(TimeUnits.Days)} days`);
console.log(`365 days in days: ${testDays.as(TimeUnits.Days)} days`);
console.log(`Are they equal? ${testYear.as(TimeUnits.Days) === testDays.as(TimeUnits.Days)}`);

console.log('\nField-wise subtraction:');
DateTimeConfig.configure({ arithmeticStrategy: 'field-wise' });
const fieldWiseDiff = testYear.subtract(testDays);
console.log(`1 year - 365 days = ${fieldWiseDiff.format()}`);

console.log('\nApproximate subtraction:');
DateTimeConfig.configure({ arithmeticStrategy: 'approximate' });
const approxDiff = testYear.subtract(testDays);
console.log(`1 year - 365 days = ${approxDiff.format()}`);

console.log('\nMillisecond subtraction:');
DateTimeConfig.configure({ arithmeticStrategy: 'millisecond' });
const msDiff = testYear.subtract(testDays);
console.log(`1 year - 365 days = ${msDiff.format()}`);

console.log('\n✅ Configuration System Demo Complete!'); 