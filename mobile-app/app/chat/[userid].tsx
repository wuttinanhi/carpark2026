import {
  ChatSocketClient,
  ChatSocketStatus,
  extractApiErrorMessage,
  SortDirection,
  type ChatMessage,
  type UserShareable,
} from "@carpark/shared";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Appbar,
  Button,
  IconButton,
  Surface,
  Text,
  TextInput,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChatBubble } from "@/components/ChatBubble";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";
import { AsyncTokenStorage } from "@/services/async-token-storage";
import { getUserDisplayName, openPhoneDialer } from "@/utils/user-actions";

const HISTORY_PAGE_LIMIT = 50;

const SOCKET_STATUS_LABELS: Record<ChatSocketStatus, string> = {
  [ChatSocketStatus.CONNECTED]: "Connected",
  [ChatSocketStatus.CONNECTING]: "Connecting...",
  [ChatSocketStatus.RECONNECTING]: "Reconnecting...",
  [ChatSocketStatus.DISCONNECTED]: "Disconnected",
};

function isMessageForConversation(
  message: ChatMessage,
  selfUserId: number,
  targetUserId: number,
): boolean {
  const fromSelfToTarget =
    message.from_user_id === selfUserId && message.to_user_id === targetUserId;
  const fromTargetToSelf =
    message.from_user_id === targetUserId && message.to_user_id === selfUserId;
  return fromSelfToTarget || fromTargetToSelf;
}

/**
 * Direct real-time conversation screen backed by REST history and ChatSocketClient WebSockets.
 */
export default function ChatDetailScreen() {
  const router = useRouter();
  const { userid } = useLocalSearchParams<{ userid: string }>();
  const { services, user: selfUser, apiUrl, showSnackbar } = useServices();

  const targetUserId = Number(userid);
  const isValidTarget = Number.isInteger(targetUserId) && targetUserId > 0;
  const selfUserId = selfUser?.id ?? 0;

  const [targetUser, setTargetUser] = useState<UserShareable | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(isValidTarget);
  const [draft, setDraft] = useState<string>("");
  const [socketStatus, setSocketStatus] = useState<ChatSocketStatus>(
    ChatSocketStatus.DISCONNECTED,
  );

  const listRef = useRef<FlatList<ChatMessage> | null>(null);
  const socketClientRef = useRef<ChatSocketClient | null>(null);

  const tokenStorage = useMemo(() => new AsyncTokenStorage(), []);

  const loadConversation = useCallback(async () => {
    if (!isValidTarget) {
      return;
    }
    setLoading(true);
    try {
      const [peer, history] = await Promise.all([
        services.users.getById(targetUserId),
        services.chat.listMessages({
          page: 1,
          limit: HISTORY_PAGE_LIMIT,
          order_by: "id",
          sort_by: SortDirection.ASC,
          to_user_id: targetUserId,
        }),
      ]);
      setTargetUser(peer);
      setMessages(history.data);
    } catch (err) {
      showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
    } finally {
      setLoading(false);
    }
  }, [isValidTarget, services, showSnackbar, targetUserId]);

  useEffect(() => {
    void loadConversation();
  }, [loadConversation]);

  useEffect(() => {
    if (!isValidTarget || selfUserId <= 0) {
      return;
    }

    const client = new ChatSocketClient({
      baseUrl: apiUrl,
      getAccessToken: async () => {
        const tokens = await tokenStorage.getTokens();
        return tokens?.access ?? null;
      },
    });
    socketClientRef.current = client;

    const unsubscribeMessage = client.onMessage((incoming) => {
      if (!isMessageForConversation(incoming, selfUserId, targetUserId)) {
        return;
      }
      setMessages((prev) => {
        if (prev.some((existing) => existing.id === incoming.id)) {
          return prev;
        }
        return [...prev, incoming];
      });
    });

    const unsubscribeError = client.onError((errorText) => {
      showSnackbar(errorText, SnackbarVariant.ERROR);
    });

    const unsubscribeStatus = client.onStatusChange((nextStatus) => {
      setSocketStatus(nextStatus);
    });

    void client.connect();

    return () => {
      unsubscribeMessage();
      unsubscribeError();
      unsubscribeStatus();
      client.disconnect();
      socketClientRef.current = null;
    };
  }, [apiUrl, isValidTarget, selfUserId, showSnackbar, targetUserId, tokenStorage]);

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    const client = socketClientRef.current;
    if (!client) {
      showSnackbar("Chat socket is not initialized.", SnackbarVariant.ERROR);
      return;
    }

    try {
      client.sendMessage(targetUserId, trimmed);
      setDraft("");
    } catch (err) {
      showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
    }
  };

  const handleCall = () => {
    if (!targetUser) {
      return;
    }
    void openPhoneDialer(targetUser.phone_number, (message) =>
      showSnackbar(message, SnackbarVariant.ERROR),
    );
  };

  const handleViewProfile = () => {
    if (!isValidTarget) {
      return;
    }
    router.push({
      pathname: "/user/[id]",
      params: { id: String(targetUserId) },
    });
  };

  const headerTitle = targetUser
    ? getUserDisplayName(targetUser)
    : `User #${userid ?? "-"}`;

  return (
    <View style={styles.container}>
      <Appbar.Header elevated>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content
          title={headerTitle}
          subtitle={SOCKET_STATUS_LABELS[socketStatus]}
          onPress={handleViewProfile}
        />
        <Appbar.Action
          icon="account-outline"
          disabled={!isValidTarget}
          onPress={handleViewProfile}
        />
        <Appbar.Action
          icon="phone"
          disabled={!targetUser?.phone_number}
          onPress={handleCall}
        />
      </Appbar.Header>

      {!isValidTarget ? (
        <View style={styles.centered}>
          <Text variant="titleMedium">Invalid conversation target</Text>
          <Button mode="contained" onPress={() => router.back()}>
            Back
          </Button>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" />
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.messageList}
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: true })
              }
              renderItem={({ item }) => (
                <ChatBubble
                  message={item}
                  isOwnMessage={item.from_user_id === selfUserId}
                />
              )}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text variant="bodyMedium" style={styles.muted}>
                    No messages yet. Say hello!
                  </Text>
                </View>
              }
            />
          )}

          <SafeAreaView edges={["bottom"]} style={styles.inputSafeArea}>
            <Surface elevation={2} style={styles.inputBar}>
              <TextInput
                mode="outlined"
                placeholder="Type a message..."
                value={draft}
                onChangeText={setDraft}
                style={styles.textInput}
                dense
                multiline
                onSubmitEditing={handleSend}
              />
              <IconButton
                icon="send"
                mode="contained"
                disabled={
                  draft.trim().length === 0 ||
                  socketStatus !== ChatSocketStatus.CONNECTED
                }
                onPress={handleSend}
              />
            </Surface>
          </SafeAreaView>
        </KeyboardAvoidingView>
      )}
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  messageList: {
    padding: 16,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
  },
  muted: {
    opacity: 0.65,
  },
  inputSafeArea: {
    backgroundColor: "#FFFFFF",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    backgroundColor: "#FFFFFF",
  },
  textInput: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: "#FFFFFF",
  },
});
