import { DateTime, TimeUnit } from './datetime';

export type HolidayRegion = 'US' | 'IN' | 'JP' | 'IL';

export interface Holiday {
  name: string;
  date: string; // ISO date string YYYY-MM-DD
  type: 'fixed' | 'floating'; // fixed = same date every year, floating = calculated
  region: HolidayRegion;
}

// Helper function to calculate US Thanksgiving (4th Thursday of November)
function getThanksgivingDate(year: number): string {
  const nov1 = new Date(year, 10, 1); // November is 10 (0-based)
  
  // Find first Thursday
  let thursday = new Date(nov1);
  while (thursday.getDay() !== 4) {
    thursday.setDate(thursday.getDate() + 1);
  }
  
  // Add 3 weeks to get to 4th Thursday
  thursday.setDate(thursday.getDate() + 21);
  
  // Format as YYYY-MM-DD
  const month = (thursday.getMonth() + 1).toString().padStart(2, '0');
  const day = thursday.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Sample holiday database - can be expanded
export const holidays: Holiday[] = [
  // 🇺🇸 US Holidays
  { name: "New Year's Day", date: "2024-01-01", type: "fixed", region: "US" },
  { name: "Martin Luther King Jr. Day", date: "2024-01-15", type: "floating", region: "US" },
  { name: "Presidents' Day", date: "2024-02-19", type: "floating", region: "US" },
  { name: "Memorial Day", date: "2024-05-27", type: "floating", region: "US" },
  { name: "Independence Day", date: "2024-07-04", type: "fixed", region: "US" },
  { name: "Labor Day", date: "2024-09-02", type: "floating", region: "US" },
  { name: "Thanksgiving Day", date: getThanksgivingDate(2024), type: "floating", region: "US" },
  { name: "Christmas Day", date: "2024-12-25", type: "fixed", region: "US" },

  // 🇮🇳 Indian Holidays
  { name: "Republic Day", date: "2024-01-26", type: "fixed", region: "IN" },
  { name: "Holi", date: "2024-03-25", type: "floating", region: "IN" },
  { name: "Independence Day", date: "2024-08-15", type: "fixed", region: "IN" },
  { name: "Diwali", date: "2024-10-31", type: "floating", region: "IN" },

  // 🇯🇵 Japanese Holidays
  { name: "New Year's Day", date: "2024-01-01", type: "fixed", region: "JP" },
  { name: "Coming of Age Day", date: "2024-01-08", type: "floating", region: "JP" },
  { name: "National Foundation Day", date: "2024-02-11", type: "fixed", region: "JP" },
  { name: "Golden Week Start", date: "2024-04-29", type: "fixed", region: "JP" },
  { name: "Golden Week End", date: "2024-05-05", type: "fixed", region: "JP" },
  { name: "Obon Festival Start", date: "2024-08-13", type: "floating", region: "JP" },
  { name: "Obon Festival End", date: "2024-08-15", type: "floating", region: "JP" },

  // 🇮🇱 Jewish Holidays (dates are approximate as they follow lunar calendar)
  { name: "Rosh Hashanah", date: "2024-10-02", type: "floating", region: "IL" },
  { name: "Yom Kippur", date: "2024-10-11", type: "floating", region: "IL" },
  { name: "Hanukkah Start", date: "2024-12-25", type: "floating", region: "IL" },
  { name: "Hanukkah End", date: "2024-01-02", type: "floating", region: "IL" }
];

// Private variable for user-defined holidays
let userDefinedHolidays: Holiday[] = [];

// Allows consumers to define their own holiday set programmatically
export function setCustomHolidays(custom: Holiday[]) {
  userDefinedHolidays = custom;
}

// Helper function to get all holidays (built-in + user-defined)
function getAllHolidays(): Holiday[] {
  return [...holidays, ...userDefinedHolidays];
}

/**
 * Check if a date string represents a holiday in the specified regions
 */
export function isHoliday(dateStr: string, regions: HolidayRegion[]): boolean {
  return getAllHolidays().some(holiday => 
    regions.includes(holiday.region) && holiday.date === dateStr
  );
}

export function getHolidayName(date: DateTime, regions: HolidayRegion[]): string | null {
  const dateStr = date.format('YYYY-MM-DD');
  const holiday = getAllHolidays().find(h => 
    regions.includes(h.region) && h.date === dateStr
  );
  return holiday ? holiday.name : null;
} 