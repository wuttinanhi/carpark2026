import { formatBangkokDateTime, type ChatHead } from "@carpark/shared";
import { StyleSheet, View } from "react-native";
import { Avatar, Card, Text } from "react-native-paper";
import { getUserDisplayName, getUserInitials } from "@/utils/user-actions";

export interface ChatHeadCardProps {
  chatHead: ChatHead;
  onPress: (targetUserId: number) => void;
}

/**
 * Displays a conversation summary row in the driver's chat inbox.
 * @param props ChatHead summary and press callback.
 */
export function ChatHeadCard({ chatHead, onPress }: ChatHeadCardProps) {
  const { target_user: targetUser, last_chat: lastChat } = chatHead;
  const preview = lastChat?.message ?? "No messages yet";
  const timestamp = formatBangkokDateTime(
    lastChat?.send_date ?? chatHead.last_update_date,
  );

  return (
    <Card
      mode="elevated"
      style={styles.card}
      onPress={() => onPress(targetUser.id)}
    >
      <Card.Content style={styles.row}>
        <Avatar.Text size={46} label={getUserInitials(targetUser)} />
        <View style={styles.body}>
          <View style={styles.topLine}>
            <Text variant="titleMedium" numberOfLines={1} style={styles.name}>
              {getUserDisplayName(targetUser)}
            </Text>
            <Text variant="bodySmall" style={styles.timestamp}>
              {timestamp}
            </Text>
          </View>
          <Text variant="bodySmall" style={styles.username} numberOfLines={1}>
            @{targetUser.username}
          </Text>
          <Text variant="bodyMedium" numberOfLines={1} style={styles.preview}>
            {preview}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  topLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  name: {
    flex: 1,
    fontWeight: "600",
  },
  timestamp: {
    opacity: 0.6,
  },
  username: {
    opacity: 0.65,
  },
  preview: {
    marginTop: 2,
    opacity: 0.85,
  },
});
