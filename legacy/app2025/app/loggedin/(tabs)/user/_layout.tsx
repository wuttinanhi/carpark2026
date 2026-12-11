import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { Slot } from "expo-router";

export const unstable_settings = {
  anchor: "/loggedin/(tabs)",
};

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <>
      {/* <Text variant="titleMedium" style={{ marginTop: 20 }}>
        user layout
      </Text> */}

      <Slot />
    </>
  );
}
