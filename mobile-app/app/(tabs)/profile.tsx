import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Divider, List, Surface, Text } from "react-native-paper";
import { ApiUrlSection } from "@/components/ApiUrlSection";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { EditProfileDialog } from "@/components/EditProfileDialog";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

/**
 * Signed-in driver profile, account settings, and logout screen.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut, showSnackbar } = useServices();

  const [editVisible, setEditVisible] = useState<boolean>(false);
  const [passwordVisible, setPasswordVisible] = useState<boolean>(false);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);
  const scrollViewRef = useRef<ScrollView | null>(null);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      showSnackbar("Signed out", SnackbarVariant.INFO);
      router.replace("/");
    } finally {
      setLoggingOut(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
        <Card mode="elevated" style={styles.card}>
          <Card.Content style={styles.profileContent}>
            <Text variant="headlineSmall">
              {user.firstname} {user.lastname}
            </Text>
            <Text variant="bodyMedium" style={styles.muted}>
              @{user.username} ({user.role})
            </Text>

            <Divider style={styles.divider} />

            <List.Item
              title="Email"
              description={user.email}
              left={(props) => <List.Icon {...props} icon="email-outline" />}
            />
            <List.Item
              title="Phone Number"
              description={user.phone_number}
              left={(props) => <List.Icon {...props} icon="phone-outline" />}
            />
            <List.Item
              title="Citizen ID"
              description={user.citizen_id}
              left={(props) => (
                <List.Icon {...props} icon="card-account-details-outline" />
              )}
            />
          </Card.Content>
          <Card.Actions>
            <Button mode="outlined" onPress={() => setEditVisible(true)}>
              Edit Profile
            </Button>
            <Button mode="contained" onPress={() => setPasswordVisible(true)}>
              Change Password
            </Button>
          </Card.Actions>
        </Card>

        <Surface style={styles.apiCard} elevation={1}>
          <ApiUrlSection
            onInputFocus={() => {
              setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
              }, 150);
            }}
          />
        </Surface>

        <Button
          mode="contained"
          buttonColor="#B71C1C"
          onPress={() => void handleLogout()}
          loading={loggingOut}
          disabled={loggingOut}
          icon="logout"
        >
          Sign Out
        </Button>
      </ScrollView>
      </KeyboardAvoidingView>

      <EditProfileDialog
        visible={editVisible}
        user={user}
        onDismiss={() => setEditVisible(false)}
      />

      <ChangePasswordDialog
        visible={passwordVisible}
        onDismiss={() => setPasswordVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 48,
    gap: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
  },
  profileContent: {
    gap: 2,
  },
  muted: {
    opacity: 0.7,
  },
  divider: {
    marginVertical: 8,
  },
  apiCard: {
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
});
