import type { PricingSetting } from "../types/pricing.js";

const MS_PER_HOUR = 60 * 60 * 1000;
const HOURS_PER_DAY = 24;

/**
 * Estimates parking fee in THB matching backend tier calculation:
 * - `< 1 hour` -> `charge_within_hour`
 * - `1..23 hours` -> `charge_more_than_a_hour * wholeHours`
 * - `>= 24 hours` -> `charge_more_than_a_day * roundedDays`
 *
 * @param startTime Reservation start timestamp.
 * @param endTime Reservation end timestamp.
 * @param pricing Active pricing tier settings.
 */
export function estimateParkingCharge(
  startTime: string | Date,
  endTime: string | Date,
  pricing: PricingSetting,
): number {
  const start = startTime instanceof Date ? startTime : new Date(startTime);
  const end = endTime instanceof Date ? endTime : new Date(endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const wholeHours = Math.floor(diffMs / MS_PER_HOUR);

  let rawCharge: number;
  if (wholeHours < 1) {
    rawCharge = pricing.charge_within_hour;
  } else if (wholeHours < HOURS_PER_DAY) {
    rawCharge = pricing.charge_more_than_a_hour * wholeHours;
  } else {
    const days = Math.max(1, Math.round(wholeHours / HOURS_PER_DAY));
    rawCharge = pricing.charge_more_than_a_day * days;
  }

  return Math.round(Math.max(0, rawCharge) * 100) / 100;
}
