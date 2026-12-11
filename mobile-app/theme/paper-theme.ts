import { MD3LightTheme, type MD3Theme } from "react-native-paper";

/**
 * Material Design 3 light theme configuration for the CarPark mobile app.
 */
export const carparkLightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#1565C0",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D1E4FF",
    onPrimaryContainer: "#001D36",
    secondary: "#00695C",
    onSecondary: "#FFFFFF",
    secondaryContainer: "#B2DFDB",
    onSecondaryContainer: "#00201C",
    background: "#F5F7FA",
    surface: "#FFFFFF",
    surfaceVariant: "#E3E8EF",
    error: "#B71C1C",
    onError: "#FFFFFF",
  },
};
