// Loans last whole days, so dates are YYYY-MM-DD strings in UTC.
// In this format, string order is date order.
export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects dates that do not exist, like 2026-02-31.
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const DAY_MS = 24 * 60 * 60_000;

// Browsers send their own date to queries. One that is more than a day off is
// replaced, so nobody can look up when a tool will be out.
export function checkToday(claimed: string) {
  const today = todayUtc();
  const isClose =
    isValidDate(claimed) &&
    Math.abs(Date.parse(claimed) - Date.parse(today)) <= DAY_MS;
  return isClose ? claimed : today;
}
