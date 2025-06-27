import { DateTime } from '../src/datetime';
import { describe, it, expect } from 'vitest';

describe('DateTime.from - parsing edge cases', () => {
  it('should return null for empty input in strict mode', () => {
    const dt = DateTime.from('', { parseMode: 'strict' });
    expect(dt).toBeNull();
  });

  it('should parse fuzzy ISO input in loose mode', () => {
    const dt = DateTime.from('2024-12-01', { parseMode: 'loose' });
    expect(dt).not.toBeNull();
  });

  it('should reject invalid input in strict mode', () => {
    const dt = DateTime.from('not-a-date', { parseMode: 'strict' });
    expect(dt).toBeNull();
  });
});