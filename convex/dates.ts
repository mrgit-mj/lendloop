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
