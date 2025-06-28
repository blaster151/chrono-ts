// Simple test for year addition
const { DateTime, TimeUnit } = require('./dist/cjs/datetime.js');

console.log('Testing year addition...');

const dt = DateTime.from("2024-01-01");
console.log('Original date:', dt?.format('YYYY-MM-DD'));
console.log('Original year:', dt?.getYear());

const result = dt?.add(1000, TimeUnit.Years);
console.log('Result date:', result?.format('YYYY-MM-DD'));
console.log('Result year:', result?.getYear());

console.log('Expected: 3024, Got:', result?.getYear());
console.log('Test passes:', result?.getYear() === 3024); 