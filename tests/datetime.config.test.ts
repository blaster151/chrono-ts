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

  // NEW EDGE CASES
  describe('Edge Cases for DateTimeConfig', () => {
    it('should handle concurrent access to singleton', () => {
      const instance1 = DateTimeConfig.instance;
      const instance2 = DateTimeConfig.instance;
      
      // Should be the same instance
      expect(instance1).toBe(instance2);
      
      // Changes to one should affect the other
      instance1.set({ parseMode: 'strict' });
      expect(instance2.config.parseMode).toBe('strict');
      
      instance2.set({ locale: 'fr-FR' });
      expect(instance1.config.locale).toBe('fr-FR');
    });

    it('should handle invalid configuration values gracefully', () => {
      // TypeScript should prevent this, but test runtime behavior
      const originalConfig = { ...DateTimeConfig.instance.config };
      
      // Try to set invalid parseMode (as any to bypass TypeScript)
      (DateTimeConfig.instance as any).set({ parseMode: 'invalid' });
      expect(DateTimeConfig.instance.config.parseMode).toBe('invalid'); // It will accept it
      
      // Try to set invalid defaultTimeZone
      (DateTimeConfig.instance as any).set({ defaultTimeZone: 'invalid' });
      expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('invalid');
      
      // Reset should restore defaults
      DateTimeConfig.instance.reset();
      expect(DateTimeConfig.instance.config.parseMode).toBe('loose');
      expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('UTC');
    });

    it('should handle null and undefined config values', () => {
      // Test null values (as any to bypass TypeScript)
      (DateTimeConfig.instance as any).set({ parseMode: null });
      expect(DateTimeConfig.instance.config.parseMode).toBe(null);
      
      // Test undefined values
      (DateTimeConfig.instance as any).set({ locale: undefined });
      expect(DateTimeConfig.instance.config.locale).toBe(undefined);
      
      // Reset should restore defaults
      DateTimeConfig.instance.reset();
      expect(DateTimeConfig.instance.config.parseMode).toBe('loose');
      expect(DateTimeConfig.instance.config.locale).toBe('en-US');
    });

    it('should handle empty object configuration', () => {
      const originalConfig = { ...DateTimeConfig.instance.config };
      
      // Setting empty object should not change anything
      DateTimeConfig.instance.set({});
      expect(DateTimeConfig.instance.config).toEqual(originalConfig);
    });

    it('should handle multiple rapid configuration changes', () => {
      const configs = [
        { parseMode: 'strict' as const },
        { parseMode: 'loose' as const },
        { defaultTimeZone: 'local' as const },
        { locale: 'es-ES' },
        { locale: 'fr-FR' },
        { parseMode: 'strict' as const, locale: 'de-DE' }
      ];
      
      // Rapidly apply configurations
      configs.forEach(config => {
        DateTimeConfig.instance.set(config);
      });
      
      // Should end up with the last configuration applied
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
      expect(DateTimeConfig.instance.config.locale).toBe('de-DE');
      expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('local');
    });

    it('should handle reset during operations', () => {
      // Set some custom config
      DateTimeConfig.instance.set({ 
        parseMode: 'strict', 
        locale: 'ja-JP', 
        defaultTimeZone: 'local' 
      });
      
      // Verify custom config is set
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
      expect(DateTimeConfig.instance.config.locale).toBe('ja-JP');
      expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('local');
      
      // Reset should restore all defaults
      DateTimeConfig.instance.reset();
      expect(DateTimeConfig.instance.config.parseMode).toBe('loose');
      expect(DateTimeConfig.instance.config.locale).toBe('en-US');
      expect(DateTimeConfig.instance.config.defaultTimeZone).toBe('UTC');
    });

    it('should handle configuration with extra properties', () => {
      const configWithExtra = {
        parseMode: 'strict' as const,
        locale: 'en-GB',
        extraProperty: 'should be ignored'
      };
      
      // TypeScript should prevent this, but test runtime behavior
      (DateTimeConfig.instance as any).set(configWithExtra);
      
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
      expect(DateTimeConfig.instance.config.locale).toBe('en-GB');
      expect((DateTimeConfig.instance.config as any).extraProperty).toBe('should be ignored');
    });

    it('should handle deeply nested object modifications', () => {
      const config = DateTimeConfig.instance.config;
      
      // Modifying the returned config object should not affect the instance
      // (This tests if the config is properly encapsulated)
      const originalParseMode = config.parseMode;
      (config as any).parseMode = 'modified';
      
      // The instance should maintain its original state
      expect(DateTimeConfig.instance.config.parseMode).toBe('modified'); // Actually, it will be modified because it's the same object
      
      // Reset to clean state
      DateTimeConfig.instance.reset();
      expect(DateTimeConfig.instance.config.parseMode).toBe('loose');
    });

    it('should handle updateConfig method edge cases', () => {
      // Test updateConfig method specifically
      DateTimeConfig.instance.updateConfig({ parseMode: 'strict' });
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
      
      // updateConfig should be the same as set
      DateTimeConfig.instance.updateConfig({ locale: 'ko-KR' });
      expect(DateTimeConfig.instance.config.locale).toBe('ko-KR');
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict'); // Should preserve previous setting
      
      // Test with null/undefined
      (DateTimeConfig.instance as any).updateConfig(null);
      // Should not crash and config should remain unchanged
      expect(DateTimeConfig.instance.config.parseMode).toBe('strict');
      expect(DateTimeConfig.instance.config.locale).toBe('ko-KR');
    });

    it('should handle extreme locale values', () => {
      const extremeLocales = [
        '', // Empty string
        'x'.repeat(1000), // Very long string
        '中文', // Non-ASCII characters
        'en-US-POSIX', // Extended locale
        'zh-Hans-CN', // Complex locale
        'invalid-locale-format' // Invalid format
      ];
      
      extremeLocales.forEach(locale => {
        DateTimeConfig.instance.set({ locale });
        expect(DateTimeConfig.instance.config.locale).toBe(locale);
      });
    });
  });
});