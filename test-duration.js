// Simple test script to debug Duration parsing
import { Duration } from './src/duration.js';

console.log('Testing Duration.parse...');

const dur = Duration.parse('1y 6mo 2w 3d 4h 30m 15s');
console.log('Duration:', dur);
console.log('Years:', dur?.getYears());
console.log('Months:', dur?.getMonths());
console.log('Weeks:', dur?.getWeeks());
console.log('Days:', dur?.getDays());
console.log('Hours:', dur?.getHours());
console.log('Minutes:', dur?.getMinutes());
console.log('Seconds:', dur?.getSeconds()); 