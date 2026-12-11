import { describe, expect, it } from "vitest";
import {
  ApiError,
  BANGKOK_TIMEZONE,
  estimateParkingCharge,
  extractApiErrorMessage,
  formatBangkokDate,
  formatBangkokDateTime,
  formatDuration,
  formatThb,
  type PricingSetting,
} from "../src/index.js";

describe("Shared utilities", () => {
  it("formats THB currency amounts", () => {
    expect(formatThb(0)).toContain("0.00");
    expect(formatThb(1234.5)).toContain("1,234.50");
    expect(formatThb(Number.NaN)).toContain("0.00");
  });

  it("formats Bangkok dates and elapsed durations", () => {
    expect(BANGKOK_TIMEZONE).toBe("Asia/Bangkok");
    // 2026-01-15T00:30:00Z is 07:30 in Asia/Bangkok (UTC+7)
    const formattedDateTime = formatBangkokDateTime("2026-01-15T00:30:00Z");
    expect(formattedDateTime).toContain("07:30");
    expect(formattedDateTime).toContain("2026");

    const formattedDate = formatBangkokDate("2026-01-15T18:00:00Z");
    // 18:00 UTC is 01:00 next day (16 Jan) in Bangkok
    expect(formattedDate).toContain("16");

    expect(formatBangkokDateTime("invalid-date")).toBe("-");
    expect(formatBangkokDate("invalid-date")).toBe("-");

    expect(
      formatDuration("2026-01-15T10:00:00Z", "2026-01-15T10:00:20Z"),
    ).toBe("< 1m");
    expect(
      formatDuration("2026-01-15T10:00:00Z", "2026-01-15T12:15:00Z"),
    ).toBe("2h 15m");
    expect(
      formatDuration("2026-01-15T10:00:00Z", "2026-01-16T13:00:00Z"),
    ).toBe("1d 3h");
  });

  it("estimates parking charges across all pricing tiers", () => {
    const pricing: PricingSetting = {
      charge_within_hour: 0,
      charge_more_than_a_hour: 15,
      charge_more_than_a_day: 120,
    };

    // < 1 hour (45 minutes)
    expect(
      estimateParkingCharge(
        "2026-01-15T10:00:00Z",
        "2026-01-15T10:45:00Z",
        pricing,
      ),
    ).toBe(0);

    // Non-zero within-hour pricing
    expect(
      estimateParkingCharge(
        "2026-01-15T10:00:00Z",
        "2026-01-15T10:45:00Z",
        { ...pricing, charge_within_hour: 10 },
      ),
    ).toBe(10);

    // 1..23 hours (3h 30m -> 3 whole hours * 15 = 45)
    expect(
      estimateParkingCharge(
        "2026-01-15T10:00:00Z",
        "2026-01-15T13:30:00Z",
        pricing,
      ),
    ).toBe(45);

    // >= 24 hours (26h -> 1 day * 120 = 120; 48h -> 2 days * 120 = 240)
    expect(
      estimateParkingCharge(
        "2026-01-15T10:00:00Z",
        "2026-01-16T12:00:00Z",
        pricing,
      ),
    ).toBe(120);
    expect(
      estimateParkingCharge(
        "2026-01-15T10:00:00Z",
        "2026-01-17T10:00:00Z",
        pricing,
      ),
    ).toBe(240);
  });

  it("extracts readable messages from ApiError and unknown errors", () => {
    const apiErrWithDetails = new ApiError(400, "Validation error", {
      email: ["Already in use"],
    });
    expect(extractApiErrorMessage(apiErrWithDetails)).toBe(
      "Validation error (email: Already in use)",
    );

    const apiErrSimple = new ApiError(404, "Not found");
    expect(extractApiErrorMessage(apiErrSimple)).toBe("Not found");

    expect(extractApiErrorMessage(new Error("Boom"))).toBe("Boom");
    expect(extractApiErrorMessage("Raw failure")).toBe("Raw failure");
    expect(extractApiErrorMessage({ error: "Server error" })).toBe(
      "Server error",
    );
    expect(extractApiErrorMessage(null, "Fallback")).toBe("Fallback");
  });
});
