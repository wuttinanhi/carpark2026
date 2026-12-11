import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { ServiceProvider } from "@/contexts/service.provider";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Slot } from "expo-router";
import { DefaultTheme, PaperProvider } from "react-native-paper";
import Toast from "react-native-toast-message";

// export const unstable_settings = {
//   anchor: "/loggedin/(tabs)",
// };

// const theme = {
//   ...DefaultTheme,
//   colors: {
//     ...DefaultTheme.colors,
//     primary: "tomato",
//     secondary: "yellow",
//   },
// };

const theme = {
  ...DefaultTheme,
  // Specify custom property
  myOwnProperty: true,
  // Specify custom property in nested object
  // colors: {
  //   ...DefaultTheme.colors,

  //   // myOwnColor: "#BADA55",
  // },
  colors: {
    ...DefaultTheme.colors,
    primary: "#1F51FF",
    // secondary: "#f1c40f",
    // tertiary: "#a1b2c3",
  },
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <PaperProvider theme={theme}>
      <ServiceProvider>
        {/* <Text variant="titleLarge" style={{ marginTop: 20 }}>
          Root layout
        </Text> */}

        <StatusBar style="auto" />

        <Slot />

        <Toast />
      </ServiceProvider>
    </PaperProvider>
  );
}
