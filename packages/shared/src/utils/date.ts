export const BANGKOK_TIMEZONE = "Asia/Bangkok";

const BANGKOK_DATETIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const BANGKOK_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "2-digit",
});

function toValidDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats an ISO timestamp or Date in the `Asia/Bangkok` timezone (date and time).
 * @param value ISO timestamp string or Date instance.
 */
export function formatBangkokDateTime(value: string | Date): string {
  const date = toValidDate(value);
  if (!date) {
    return "-";
  }
  return BANGKOK_DATETIME_FORMATTER.format(date);
}

/**
 * Formats an ISO timestamp or Date in the `Asia/Bangkok` timezone (date only).
 * @param value ISO timestamp string or Date instance.
 */
export function formatBangkokDate(value: string | Date): string {
  const date = toValidDate(value);
  if (!date) {
    return "-";
  }
  return BANGKOK_DATE_FORMATTER.format(date);
}

/**
 * Formats an elapsed duration between start and end timestamps (e.g. `2h 15m`, `1d 3h`).
 * @param startTime Reservation start timestamp.
 * @param endTime Optional reservation end timestamp; defaults to the current time when omitted or null.
 */
export function formatDuration(
  startTime: string | Date,
  endTime?: string | Date | null,
): string {
  const start = toValidDate(startTime);
  const end = endTime ? toValidDate(endTime) : new Date();
  if (!start || !end) {
    return "-";
  }

  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 1) {
    return "< 1m";
  }

  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days}d`);
  }
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0 && days === 0) {
    parts.push(`${minutes}m`);
  }
  return parts.join(" ");
}
