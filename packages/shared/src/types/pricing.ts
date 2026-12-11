/**
 * Singleton parking fee configuration in THB.
 */
export interface PricingSetting {
  charge_within_hour: number;
  charge_more_than_a_hour: number;
  charge_more_than_a_day: number;
}
