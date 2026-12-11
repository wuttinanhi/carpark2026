import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { HapticTab } from "@/components/haptic-tab";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import AntDesign from "@expo/vector-icons/AntDesign";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Tabs } from "expo-router";
import Toast from "react-native-toast-message";

export const unstable_settings = {
  anchor: "/loggedin/(tabs)",
};

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <>
      {/* <Text variant="titleLarge" style={{ marginTop: 50 }}>
        loggedin layout
      </Text> */}

      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
          headerShown: false,
          tabBarButton: HapticTab,
        }}
      >
        <Tabs.Screen
          name="(tabs)/index"
          options={{
            title: "Reservation",
            tabBarIcon: ({ color }) => (
              <AntDesign name="book" size={30} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="(tabs)/chat"
          options={{
            title: "Chat",
            tabBarIcon: ({ color }) => (
              <Ionicons name="chatbubble-ellipses" size={30} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="(tabs)/car"
          options={{
            title: "Car",
            tabBarIcon: ({ color }) => (
              <FontAwesome5 name="car-side" size={25} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="(tabs)/invoice"
          options={{
            title: "Invoice",
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="payments" size={30} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="(tabs)/user"
          options={{
            title: "User",
            tabBarIcon: ({ color }) => (
              <FontAwesome name="user" size={30} color={color} />
            ),
          }}
        />
      </Tabs>

      <StatusBar style="auto" />

      <Toast />
    </>
  );
}
