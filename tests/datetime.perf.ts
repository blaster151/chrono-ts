import { DateTime } from '../src/datetime';
import { performance } from 'perf_hooks';
import { describe, test } from '@jest/globals';

// Utility function to run performance tests
function runPerfTest(name: string, fn: () => void, iterations: number = 10000): void {
  // Warm-up phase
  for (let i = 0; i < 1000; i++) fn();

  const times: number[] = [];
  
  // Test phase
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }

  const total = times.reduce((a, b) => a + b, 0);
  const avg = total / times.length;
  const min = Math.min(...times);
  const max = Math.max(...times);
  const p95 = times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)];

  console.log(`\n🔍 ${name}`);
  console.log(`  Average: ${avg.toFixed(3)}ms`);
  console.log(`  Min: ${min.toFixed(3)}ms`);
  console.log(`  Max: ${max.toFixed(3)}ms`);
  console.log(`  95th percentile: ${p95.toFixed(3)}ms`);
  console.log(`  Total time: ${total.toFixed(3)}ms`);
  console.log(`  Operations/sec: ${(1000 / avg).toFixed(0)}`);
}

describe('DateTime Performance Tests', () => {
  describe('SQL Date Parsing', () => {
    // Test data
    const standardDate = '2024-03-19 12:34:56';
    const isoDate = '2024-03-19T12:34:56Z';
    const oracleDate = '19-MAR-24 02.30.00 PM';
    const compactDate = '20240319123456';

    test('Parse performance - without cache', () => {
      // Reset cache before each format test
      // @ts-ignore - accessing private static property for testing
      DateTime.lastSuccessfulSQLFormat = null;

      console.log('\n📊 SQL Date Parsing Performance (No Cache)');
      
      runPerfTest('Standard SQL format', () => {
        DateTime.fromSQL(standardDate);
      });

      runPerfTest('ISO format', () => {
        DateTime.fromSQL(isoDate);
      });

      runPerfTest('Oracle format', () => {
        DateTime.fromSQL(oracleDate);
      });

      runPerfTest('Compact format', () => {
        DateTime.fromSQL(compactDate);
      });
    });

    test('Parse performance - with cache', () => {
      console.log('\n📊 SQL Date Parsing Performance (With Cache)');
      
      // Warm up cache with standard format
      DateTime.fromSQL(standardDate);
      runPerfTest('Standard SQL format (cached)', () => {
        DateTime.fromSQL(standardDate);
      });

      // Warm up cache with ISO format
      DateTime.fromSQL(isoDate);
      runPerfTest('ISO format (cached)', () => {
        DateTime.fromSQL(isoDate);
      });

      // Warm up cache with Oracle format
      DateTime.fromSQL(oracleDate);
      runPerfTest('Oracle format (cached)', () => {
        DateTime.fromSQL(oracleDate);
      });

      // Warm up cache with compact format
      DateTime.fromSQL(compactDate);
      runPerfTest('Compact format (cached)', () => {
        DateTime.fromSQL(compactDate);
      });
    });

    test('Mixed format performance', () => {
      console.log('\n📊 Mixed Format Performance');
      
      const formats = [
        standardDate,
        isoDate,
        oracleDate,
        compactDate
      ];

      runPerfTest('Random format selection', () => {
        const format = formats[Math.floor(Math.random() * formats.length)];
        DateTime.fromSQL(format);
      });
    });

    test('Comparison with native Date', () => {
      console.log('\n📊 Comparison with native Date');

      runPerfTest('Native Date.parse', () => {
        new Date(isoDate);
      });

      runPerfTest('DateTime.fromSQL', () => {
        DateTime.fromSQL(isoDate);
      });
    });
  });
}); 