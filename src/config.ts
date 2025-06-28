export type ParseMode = 'strict' | 'loose';
export type DefaultTimeZone = 'UTC' | 'local';

export interface DateTimeConfigOptions {
  parseMode: ParseMode;
  defaultTimeZone: DefaultTimeZone;
  locale: string;
}

export class DateTimeConfig {
  private static _instance: DateTimeConfig;

  config: DateTimeConfigOptions = {
    parseMode: 'loose',
    defaultTimeZone: 'UTC',
    locale: 'en-US',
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
    };
  }
}
