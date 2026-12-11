const THB_FORMATTER = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric amount in Thai Baht (THB) with two decimal places.
 * @param amount Monetary amount in THB.
 */
export function formatThb(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return THB_FORMATTER.format(safeAmount);
}
