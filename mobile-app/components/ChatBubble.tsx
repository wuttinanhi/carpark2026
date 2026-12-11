import { formatBangkokDateTime, type ChatMessage } from "@carpark/shared";
import { StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";

export interface ChatBubbleProps {
  message: ChatMessage;
  isOwnMessage: boolean;
}

/**
 * Renders a single direct chat message bubble aligned by sender ownership.
 * @param props Chat message payload and sender ownership flag.
 */
export function ChatBubble({ message, isOwnMessage }: ChatBubbleProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.row,
        isOwnMessage ? styles.ownRow : styles.peerRow,
      ]}
    >
      <Surface
        elevation={1}
        style={[
          styles.bubble,
          isOwnMessage
            ? { backgroundColor: theme.colors.primary }
            : { backgroundColor: theme.colors.surface },
        ]}
      >
        <Text
          variant="bodyMedium"
          style={
            isOwnMessage
              ? { color: theme.colors.onPrimary }
              : { color: theme.colors.onSurface }
          }
        >
          {message.message}
        </Text>
        <Text
          variant="labelSmall"
          style={[
            styles.timestamp,
            isOwnMessage
              ? { color: theme.colors.onPrimary }
              : { color: theme.colors.onSurfaceVariant },
          ]}
        >
          {formatBangkokDateTime(message.send_date)}
        </Text>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginVertical: 4,
  },
  ownRow: {
    justifyContent: "flex-end",
  },
  peerRow: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 4,
  },
  timestamp: {
    opacity: 0.75,
    alignSelf: "flex-end",
  },
});
