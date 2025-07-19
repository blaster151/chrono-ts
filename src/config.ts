export type ParseMode = 'strict' | 'loose';
export type DefaultTimeZone = 'UTC' | 'local';
export type DurationMode = 'strict' | 'loose';
export type ArithmeticStrategy = 'field-wise' | 'approximate' | 'millisecond';

export interface DateTimeConfigOptions {
  parseMode: ParseMode;
  defaultTimeZone: DefaultTimeZone;
  locale: string;
  durationMode: DurationMode;
  arithmeticStrategy: ArithmeticStrategy;
}

export class DateTimeConfig {
  private static _instance: DateTimeConfig;

  config: DateTimeConfigOptions = {
    parseMode: 'loose',
    defaultTimeZone: 'UTC',
    locale: 'en-US',
    durationMode: 'loose',
    arithmeticStrategy: 'field-wise',
  };

  private constructor() {}

  static get instance(): DateTimeConfig {
    if (!this._instance) {
      this._instance = new DateTimeConfig();
    }
    return this._instance;
  }

  updateConfig(newConfig: Partial<DateTimeConfigOptions>): void {
    this.config = { ...this.config, ...newConfig };
  }

  set(newConfig: Partial<DateTimeConfigOptions>): void {
    this.updateConfig(newConfig);
  }

  reset(): void {
    this.config = {
      parseMode: 'loose',
      defaultTimeZone: 'UTC',
      locale: 'en-US',
      durationMode: 'loose',
      arithmeticStrategy: 'field-wise',
    };
  }

  /**
   * Configure global DateTime and Duration behavior
   * 
   * @example
   * ```typescript
   * // Set strict mode for durations
   * DateTimeConfig.configure({
   *   durationMode: 'strict',
   *   arithmeticStrategy: 'field-wise'
   * });
   * 
   * // Configure for development (loose parsing, strict arithmetic)
   * DateTimeConfig.configure({
   *   parseMode: 'loose',
   *   durationMode: 'strict',
   *   arithmeticStrategy: 'millisecond'
   * });
   * ```
   */
  static configure(options: Partial<DateTimeConfigOptions>): void {
    DateTimeConfig.instance.updateConfig(options);
  }
}
