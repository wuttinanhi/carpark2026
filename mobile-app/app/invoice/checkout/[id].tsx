import { useLocalSearchParams } from "expo-router";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

/**
 * Placeholder screen for Stripe invoice checkout, scheduled for Phase 11.
 */
export default function InvoiceCheckoutPlaceholderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <PlaceholderScreen
      title="Invoice Checkout"
      subtitle={`Invoice #${id ?? "-"}`}
      description="Stripe PaymentSheet checkout flow will be implemented in Phase 11."
      showBack
    />
  );
}
