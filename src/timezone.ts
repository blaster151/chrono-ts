import { TimeZoneOptions, TimeZoneInfo } from './types';

export function createInTimeZone(timeZone: string): Date {
  const date = new Date();
  return convertToTimeZone(date, timeZone);
}

export function convertToTimeZone(date: Date, targetTimeZone: string): Date {
  try {
    // If target is UTC, return the date as is since input is already UTC
    if (targetTimeZone === 'UTC') {
      return new Date(date.getTime());
    }

    // For other timezones, we need to convert from UTC to target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: targetTimeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    // Get the parts in target timezone
    const parts = formatter.formatToParts(date);
    const values: { [key: string]: number } = {};
    parts.forEach(part => {
      if (part.type !== 'literal') {
        values[part.type] = parseInt(part.value);
      }
    });
    
    // Create a date in target timezone
    return new Date(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second
    );
  } catch (e) {
    throw new Error(`Invalid timezone: ${targetTimeZone}`);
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