import { useLocalSearchParams } from "expo-router";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

/**
 * Placeholder screen for shareable user public profile, scheduled for Phase 11.
 */
export default function UserPublicProfilePlaceholderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <PlaceholderScreen
      title="Driver Profile"
      subtitle={`User #${id ?? "-"}`}
      description="Public driver contact details, direct phone call, and chat shortcut will be implemented in Phase 11."
      showBack
    />
  );
}
