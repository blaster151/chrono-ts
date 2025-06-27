import { DateTimeConfig } from '../src/config';
import { describe, it, expect, beforeEach } from 'vitest';

describe('DateTimeConfig singleton behavior', () => {
  beforeEach(() => {
    DateTimeConfig.instance.reset(); // Ensure clean config before each test
  });

  it('should allow global config override', () => {
    DateTimeConfig.instance.set({ parseMode: 'strict' });
    expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
  });

  it('should fall back to defaults if no override is present', () => {
    expect(DateTimeConfig.instance.config.locale).toBe('en-US');
  });

  it('should merge new config without replacing existing values', () => {
    DateTimeConfig.instance.set({ parseMode: 'strict' });
    DateTimeConfig.instance.set({ defaultTimeZone: 'UTC' });
    expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
    expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('UTC');
  });
});