// ✅ Validate if an input is a valid date
export function isValidDate(input: any): boolean {
    if (typeof input === "number") return !isNaN(new Date(input).getTime());
    if (typeof input === "string") return !isNaN(new Date(input).getTime());
    if (input instanceof Date) return !isNaN(input.getTime());
    return false;
  }
  
  // ✅ Convert a string to a proper Date object
  export function parseDate(input: string): Date | null {
    const parsed = new Date(input);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  
  // ✅ Ensure immutability by returning a cloned Date
  export function cloneDate(date: Date): Date {
    return new Date(date.getTime());
  }
  