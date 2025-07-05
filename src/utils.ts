// ✅ Validate if an input is a valid date
export function isValidDate(input: any): boolean {
    if (typeof input === "number") {
      const date = new Date(input);
      return !isNaN(date.getTime());
    }
    if (typeof input === "string") {
      const date = new Date(input);
      if (isNaN(date.getTime())) return false;
      
      // For UTC date strings (ending with Z), be more lenient with validation
      if (input.trim().endsWith('Z') || input.includes('T')) {
        return true;
      }
      
      // Additional validation for YYYY-MM-DD format - check if the parsed date matches the input
      // This catches cases like "2023-02-29" which gets corrected to "2023-03-01"
      const dateStr = input.trim();
      if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateStr.split('-').map(Number);
        // Account for timezone offset when comparing dates
        const utcDate = new Date(Date.UTC(year, month - 1, day));
        return utcDate.getUTCFullYear() === year && 
               utcDate.getUTCMonth() === month - 1 && 
               utcDate.getUTCDate() === day;
      }
      return true; // For other string formats, trust the Date constructor
    }
    if (input instanceof Date) return !isNaN(input.getTime());
    return false;
  }
  
  // ✅ Convert a string to a proper Date object
  export function parseDate(input: string): Date | null {
    const parsed = new Date(input);
    if (isNaN(parsed.getTime())) return null;
    
    // For UTC date strings or time strings, be more lenient
    if (input.trim().endsWith('Z') || input.includes('T')) {
      return parsed;
    }
    
    // Additional validation for YYYY-MM-DD format - check if the parsed date matches the input
    const dateStr = input.trim();
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      // Use UTC comparison to avoid timezone issues
      const utcDate = new Date(Date.UTC(year, month - 1, day));
      if (utcDate.getUTCFullYear() !== year || 
          utcDate.getUTCMonth() !== month - 1 || 
          utcDate.getUTCDate() !== day) {
        return null; // Invalid date (e.g., Feb 29 in non-leap year)
      }
    }
    
    return parsed;
  }
  
  // ✅ Ensure immutability by returning a cloned Date
  export function cloneDate(date: Date): Date {
    return new Date(date.getTime());
  }

  /**
   * Get the number of days in a quarter for a given date
   */
  export function getDaysInQuarter(date: Date): number {
    const year = date.getFullYear();
    const month = date.getMonth(); // 0-based
    const quarter = Math.floor(month / 3) + 1;
    
    switch (quarter) {
      case 1: // Q1: Jan, Feb, Mar
        const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        return 31 + (isLeapYear ? 29 : 28) + 31; // Jan + Feb + Mar
      case 2: // Q2: Apr, May, Jun
        return 30 + 31 + 30; // Apr + May + Jun
      case 3: // Q3: Jul, Aug, Sep
        return 31 + 31 + 30; // Jul + Aug + Sep  
      case 4: // Q4: Oct, Nov, Dec
        return 31 + 30 + 31; // Oct + Nov + Dec
      default:
        throw new Error('Invalid quarter');
    }
  }

  /**
   * Convert days to weeks with optional rounding
   */
  export function daysToWeeks(days: number, round: 'floor' | 'ceil' | 'round' = 'round'): number {
    const weeks = days / 7;
    switch (round) {
      case 'floor':
        return Math.floor(weeks);
      case 'ceil':
        return Math.ceil(weeks);
      case 'round':
      default:
        return Math.round(weeks * 100) / 100; // Round to 2 decimal places
    }
  }

  /**
   * Get the number of weeks in a month based on week start preference
   * This handles the edge case mentioned in the feedback correctly
   */
  export function getWeeksInMonth(date: Date, options: { weekStartsOn?: 0 | 1 } = {}): number {
    const { weekStartsOn = 1 } = options; // Default to Monday = 1
    
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // Get first and last day of the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0); // Last day of current month
    
    // Get day of week for first and last day (0 = Sunday, 1 = Monday, etc.)
    let firstDayOfWeek = firstDay.getDay();
    let lastDayOfWeek = lastDay.getDay();
    
    // Adjust for week start preference (convert to 0-based where 0 = weekStartsOn)
    firstDayOfWeek = (firstDayOfWeek - weekStartsOn + 7) % 7;
    lastDayOfWeek = (lastDayOfWeek - weekStartsOn + 7) % 7;
    
    // Calculate the total days in the month
    const daysInMonth = lastDay.getDate();
    
    // Days from the start of the first week to the end of the last week
    const totalDaysSpanned = daysInMonth + firstDayOfWeek;
    
    // Calculate number of weeks by dividing total span by 7 and rounding up
    return Math.ceil(totalDaysSpanned / 7);
  }

  /**
   * Check if a date falls within an interval (equivalent to date-fns isWithinInterval)
   * This is a standalone function for compatibility, but prefer using Interval.contains()
   */
  export function isWithinInterval(date: Date, interval: { start: Date; end: Date }): boolean {
    const dateTime = date.getTime();
    const startTime = interval.start.getTime();
    const endTime = interval.end.getTime();
    
    return dateTime >= startTime && dateTime <= endTime;
  }
  