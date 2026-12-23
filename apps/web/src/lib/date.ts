export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export function getTodayDateString(timeZone: string = DEFAULT_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const parts = dateStr.split("-").map(Number);
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function getIsoWeekday(dateStr: string): number {
  const parts = dateStr.split("-").map(Number);
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function formatDisplayDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  },
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const parts = dateStr.split("-").map(Number);
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  // Use noon UTC so timezone conversion never shifts the intended local calendar date.
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone }).format(date);
}

export function formatShortWeekday(dateStr: string): string {
  return formatDisplayDate(dateStr, { weekday: "short" });
}

export function formatDayNumber(dateStr: string): string {
  const parts = dateStr.split("-");
  return String(Number(parts[2] ?? "1"));
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function getWeekDates(anchorDate: string): string[] {
  const weekday = getIsoWeekday(anchorDate); // 1=Mon .. 7=Sun
  const monday = addDays(anchorDate, -(weekday - 1));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function formatTimeInZone(
  isoTimestamp: string,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(isoTimestamp));
}
