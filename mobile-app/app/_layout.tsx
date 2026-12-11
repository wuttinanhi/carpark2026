import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ServiceProvider } from "@/contexts/ServiceProvider";
import { carparkLightTheme } from "@/theme/paper-theme";

/**
 * Root Expo Router layout providing safe-area, Paper theme, and service context.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={carparkLightTheme}>
        <ServiceProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </ServiceProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
