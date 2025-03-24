import { describe, test, beforeEach, expect } from 'vitest';
import { DateTime } from '../src/datetime';
import { DateTimeConfig } from '../src/config';

describe('[Core] DateTimeConfig Singleton', () => {
  beforeEach(() => {
    DateTimeConfig.instance.reset(); // Reset global config before each test
  });

  test('default config is strict + UTC', () => {
    const cfg = DateTimeConfig.instance.config;
    expect(cfg.parseMode).toBe('strict');
    expect(cfg.defaultTimeZone).toBe('UTC');
    expect(cfg.locale).toBe('en-US');
  });

  test('update() changes global config', () => {
    DateTimeConfig.instance.update({
      parseMode: 'loose',
      defaultTimeZone: 'America/New_York',
    });

    const cfg = DateTimeConfig.instance.config;
    expect(cfg.parseMode).toBe('loose');
    expect(cfg.defaultTimeZone).toBe('America/New_York');
  });

  test('per-call config does not mutate global config', () => {
    DateTime.from('2024-03-19T00:00:00Z', { parseMode: 'loose' });

    const cfg = DateTimeConfig.instance.config;
    expect(cfg.parseMode).toBe('strict'); // still strict globally
  });

  test('reset() restores default config', () => {
    DateTimeConfig.instance.update({ locale: 'fr' });
    expect(DateTimeConfig.instance.config.locale).toBe('fr');

    DateTimeConfig.instance.reset();
    expect(DateTimeConfig.instance.config.locale).toBe('en-US');
  });
});
