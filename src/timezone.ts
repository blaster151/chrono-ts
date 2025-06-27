import { TimeZoneOptions, TimeZoneInfo } from './types';

export function createInTimeZone(timeZone: string): Date {
  const date = new Date();
  return convertToTimeZone(date, timeZone);
}

export function convertToTimeZone(date: Date, targetTimeZone: string): Date {
  try {
    // If target is UTC, convert to UTC
    if (targetTimeZone === 'UTC') {
      return new Date(date.toISOString());
    }

    // For other timezones, we need to convert from current timezone to target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: targetTimeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
      hour12: false,
      timeZoneName: 'short'
    });
    
    // Get the parts in target timezone
    const parts = formatter.formatToParts(date);
    const values: { [key: string]: number } = {};
    parts.forEach(part => {
      if (part.type !== 'literal' && part.type !== 'timeZoneName') {
        values[part.type] = parseInt(part.value);
      }
    });
    
    // Create a date in UTC, then adjust for target timezone offset
    const utcDate = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second,
      values.fractionalSecond || 0
    );

    // Get the target timezone offset in minutes
    const targetDate = new Date(utcDate);
    const targetOffset = targetDate.getTimezoneOffset(); // Don't negate, getTimezoneOffset already returns negative for positive offsets
    
    // Adjust the UTC date by subtracting the target timezone offset
    return new Date(utcDate - targetOffset * 60 * 1000);
  } catch (e) {
    throw new Error('Invalid time zone');
  }
}

export function isInDST(date: Date): boolean {
  const jan = new Date(date.getFullYear(), 0, 1);
  const jul = new Date(date.getFullYear(), 6, 1);
  const standardOffset = Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
  return date.getTimezoneOffset() < standardOffset;
}

export function getTimeZoneName(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function getTimeZoneInfo(date: Date = new Date(), options: TimeZoneOptions = {}): TimeZoneInfo {
  const { timeZone, locale = 'en-US' } = options;
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone,
    timeZoneName: 'long',
  });
  
  const parts = formatter.formatToParts(date);
  const timeZoneName = parts.find(part => part.type === 'timeZoneName')?.value || '';
  const offset = date.getTimezoneOffset();
  
  return {
    name: timeZoneName,
    offset: -offset, // Convert to positive offset
    isDST: isInDST(date)
  };
} 