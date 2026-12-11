import { useLocalSearchParams } from "expo-router";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

/**
 * Placeholder screen for direct user chat detail, scheduled for Phase 11.
 */
export default function ChatDetailPlaceholderScreen() {
  const { userid } = useLocalSearchParams<{ userid: string }>();

  return (
    <PlaceholderScreen
      title="Conversation"
      subtitle={`User #${userid ?? "-"}`}
      description="Live message thread via ChatSocketClient will be implemented in Phase 11."
      showBack
    />
  );
}
