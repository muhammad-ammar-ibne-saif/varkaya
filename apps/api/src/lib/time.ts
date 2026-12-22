// The business runs on Pakistan time (UTC+5, no daylight saving) while the
// server runs on UTC, so days and months must be cut on Pakistan boundaries.
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

export function pktParts(date = new Date()) {
  const shifted = new Date(date.getTime() + PKT_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
}

export function pktDayKey(date: Date): string {
  return new Date(date.getTime() + PKT_OFFSET_MS).toISOString().slice(0, 10);
}

export function startOfPktDay(date = new Date()): Date {
  const { year, month, day } = pktParts(date);
  return new Date(Date.UTC(year, month - 1, day) - PKT_OFFSET_MS);
}

/** Start of the month (inclusive) and of the next one (exclusive). Month may overflow 1-12. */
export function pktMonthRange(year: number, month: number) {
  return {
    gte: new Date(Date.UTC(year, month - 1, 1) - PKT_OFFSET_MS),
    lt: new Date(Date.UTC(year, month, 1) - PKT_OFFSET_MS),
  };
}
