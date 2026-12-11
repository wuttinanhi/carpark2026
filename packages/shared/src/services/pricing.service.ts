import type { ApiClient } from "../client/api-client.js";
import type { PricingSetting } from "../types/pricing.js";

/**
 * Service handling singleton parking rate settings.
 */
export class PricingService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Retrieves the current parking pricing tiers.
   */
  public getPricing(): Promise<PricingSetting> {
    return this.client.get<PricingSetting>("/api/v1/settings/pricing/");
  }

  /**
   * Updates the parking pricing tiers (admin only).
   * @param dto Updated pricing configuration.
   */
  public adminUpdatePricing(dto: PricingSetting): Promise<PricingSetting> {
    return this.client.put<PricingSetting>(
      "/api/v1/admin/settings/pricing/",
      dto,
    );
  }
}
