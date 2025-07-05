import { DateTime } from './datetime';

export enum TimeUnit {
  Milliseconds = 'milliseconds',
  Seconds = 'seconds',
  Minutes = 'minutes',
  Hours = 'hours',
  Days = 'days',
  Weeks = 'weeks',
  Months = 'months',
  Years = 'years'
}

// Legacy alias for backward compatibility - will be removed in future version
export const RelativeUnit = TimeUnit;

export enum RelativeCutoff {
  MomentAgo = 'moment',
  Yesterday = 'yesterday',
  LastWeek = 'lastWeek'
}

export interface FromNowOptions {
  cutoff?: RelativeCutoff;
  unit?: TimeUnit;
  granularity?: string;
  numeric?: 'always' | 'auto';
  locale?: string;
  style?: 'long' | 'short' | 'narrow';
}

export interface RecurrenceRule {
  weekday?: number;
  nthWeekday?: number;
  lastWeekday?: boolean;
  businessDays?: boolean;
  until?: DateTime;
}

export interface RecurrenceOptions {
  interval?: number;
  unit?: TimeUnit;
  maxOccurrences?: number;
  until?: DateTime;
}

export interface TimeZoneOptions {
  timeZone?: string;
  locale?: string;
}

export interface TimeZoneInfo {
  name: string;
  offset: number;
  isDST: boolean;
}

export enum Frequency {
  Daily = 'daily',
  Weekly = 'weekly',
  Monthly = 'monthly',
  Yearly = 'yearly'
}

export enum WeekDay {
  Sunday = 0,
  Monday = 1,
  Tuesday = 2,
  Wednesday = 3,
  Thursday = 4,
  Friday = 5,
  Saturday = 6
}

export enum TimeZone {
  UTC = 'UTC',
  AmericaNewYork = 'America/New_York',
  AmericaLosAngeles = 'America/Los_Angeles',
  AmericaStJohns = 'America/St_Johns', // Newfoundland Time (UTC-3:30)
  EuropeAmsterdam = 'Europe/Amsterdam',
  EuropeLondon = 'Europe/London',
  AsiaTokyo = 'Asia/Tokyo',
  AustraliaSydney = 'Australia/Sydney',
  // Add more as needed
} 