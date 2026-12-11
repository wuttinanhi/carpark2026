import {
  extractApiErrorMessage,
  UserRole,
  type UserShareable,
} from "@carpark/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Avatar,
  Button,
  Card,
  Chip,
  Divider,
  Icon,
  List,
  Text,
} from "react-native-paper";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";
import {
  getUserDisplayName,
  getUserInitials,
  openPhoneDialer,
} from "@/utils/user-actions";

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: "Administrator",
  [UserRole.USER]: "Driver",
};

/**
 * Displays another user's shareable public profile with direct Call and Chat actions.
 */
export default function UserPublicProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, user: currentUser, showSnackbar } = useServices();

  const targetUserId = Number(id);
  const isValidUserId = Number.isInteger(targetUserId) && targetUserId > 0;
  const isSelf = currentUser?.id === targetUserId;

  const [profile, setProfile] = useState<UserShareable | null>(null);
  const [loading, setLoading] = useState<boolean>(isValidUserId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!isValidUserId) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const userDetails = await services.users.getById(targetUserId);
      setProfile(userDetails);
    } catch (err) {
      const message = extractApiErrorMessage(err);
      setErrorMessage(message);
      showSnackbar(message, SnackbarVariant.ERROR);
    } finally {
      setLoading(false);
    }
  }, [isValidUserId, services, showSnackbar, targetUserId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleCall = () => {
    if (!profile) {
      return;
    }
    void openPhoneDialer(profile.phone_number, (message) =>
      showSnackbar(message, SnackbarVariant.ERROR),
    );
  };

  const handleChat = () => {
    if (!profile) {
      return;
    }
    router.push({
      pathname: "/chat/[userid]",
      params: { userid: String(profile.id) },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Driver Profile" showBack />

      {!isValidUserId ? (
        <View style={styles.centeredBody}>
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.statusContent}>
              <Icon source="alert-circle-outline" size={44} color="#B71C1C" />
              <Text variant="titleMedium">Invalid User ID</Text>
              <Text variant="bodyMedium" style={styles.muted}>
                Unable to load profile for the requested user.
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button mode="contained" onPress={() => router.back()}>
                Back
              </Button>
            </Card.Actions>
          </Card>
        </View>
      ) : loading ? (
        <View style={styles.centeredBody}>
          <ActivityIndicator size="large" />
        </View>
      ) : errorMessage || !profile ? (
        <View style={styles.centeredBody}>
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.statusContent}>
              <Icon source="account-alert-outline" size={44} color="#B71C1C" />
              <Text variant="titleMedium">Profile Unavailable</Text>
              <Text variant="bodyMedium" style={styles.errorText}>
                {errorMessage ?? "User profile could not be loaded."}
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button mode="outlined" onPress={() => router.back()}>
                Back
              </Button>
              <Button
                mode="contained"
                icon="refresh"
                onPress={() => void loadProfile()}
              >
                Retry
              </Button>
            </Card.Actions>
          </Card>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card mode="elevated" style={styles.card}>
            <Card.Content style={styles.profileContent}>
              <View style={styles.avatarHeader}>
                <Avatar.Text size={64} label={getUserInitials(profile)} />
                <View style={styles.identityBlock}>
                  <Text variant="headlineSmall">
                    {getUserDisplayName(profile)}
                  </Text>
                  <Text variant="bodyMedium" style={styles.muted}>
                    @{profile.username}
                  </Text>
                  <Chip compact mode="flat" style={styles.roleChip}>
                    {ROLE_LABELS[profile.role]}
                  </Chip>
                </View>
              </View>

              <Divider style={styles.divider} />

              <List.Item
                title="Email"
                description={profile.email}
                left={(props) => <List.Icon {...props} icon="email-outline" />}
              />
              <List.Item
                title="Phone Number"
                description={profile.phone_number || "-"}
                left={(props) => <List.Icon {...props} icon="phone-outline" />}
              />
            </Card.Content>

            <Card.Actions style={styles.actionRow}>
              <Button
                mode="outlined"
                icon="phone"
                onPress={handleCall}
                disabled={!profile.phone_number.trim()}
                style={styles.actionButton}
              >
                Call
              </Button>
              <Button
                mode="contained"
                icon="chat"
                onPress={handleChat}
                disabled={isSelf}
                style={styles.actionButton}
              >
                {isSelf ? "You" : "Chat"}
              </Button>
            </Card.Actions>
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centeredBody: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
  },
  statusContent: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 20,
  },
  profileContent: {
    gap: 4,
  },
  avatarHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 8,
  },
  identityBlock: {
    flex: 1,
    alignItems: "flex-start",
    gap: 4,
  },
  roleChip: {
    marginTop: 2,
  },
  divider: {
    marginVertical: 8,
  },
  actionRow: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  actionButton: {
    flex: 1,
  },
  muted: {
    opacity: 0.7,
    textAlign: "center",
  },
  errorText: {
    color: "#B71C1C",
    textAlign: "center",
  },
});
